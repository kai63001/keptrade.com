import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios, users, tradeEntries, takeProfitLevels, tradePsychology, tradePlaybooks, manualCloses as manualClosesTable, userPreferences, tradeJournal } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { normalizeBreakevenSettings, isBreakevenTrade } from '@/lib/utils/breakeven';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { uploadTradeScreenshots } from '@/lib/storage/trade-files';
import { prepareTradeComputation, TradeValidationError, type StopLossInput, type TakeProfitInput, type ManualCloseInput, type TradeComputationResult } from '@/lib/trades/calculations';
import { canCreateTrade, canUseAdvancedTradeFeatures, canUsePsychologyTracking } from '@/lib/utils/trade-validation';
import { validateImageFiles } from '@/lib/utils/image-validation';

// Interfaces for request data
interface TakeProfitRequest {
  price: string;
  quantity: string;
  isHit?: boolean;
  hitTime?: string;
  actualPrice?: string;
}

interface ManualCloseRequest {
  price: string;
  quantity: string;
  fees?: string;
  executionTime?: string;
  reason?: string;
}

interface StopLossRequest {
  price: string;
  isHit?: boolean;
  hitTime?: string;
}

interface RuleCompletionData {
  playbookId: string;
  completions?: Record<string, boolean | string | number>;
  overallCompliance?: boolean;
}

interface PsychologyPayload {
  emotionBefore?: string | null;
  emotionAfter?: string | null;
  confidenceLevel?: string | number | null;
  wasPlanned?: boolean;
  followedRules?: boolean;
  marketCondition?: string | null;
}

interface JournalPayload {
  journalEntry?: string | null;
  quickNotes?: string | null;
  lessonsLearned?: string | null;
  whatWentWell?: string | null;
  whatToImprove?: string | null;
}

interface TradeCreationPayload {
  portfolioId: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  quantity: string;
  entryPrice: string;
  fee?: string;
  stopLoss?: string | StopLossRequest | null;
  takeProfits?: TakeProfitRequest[];
  manualCloses?: ManualCloseRequest[];
  executionTime?: string;
  psychology?: PsychologyPayload;
  selectedPlaybookIds?: string[];
  ruleCompletionData?: RuleCompletionData[];
  journal?: JournalPayload;
}

// GET - List all trades for user's active portfolio
export async function GET(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const portfolioId = searchParams.get('portfolioId');
    const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
    const perPageParam = Number.parseInt(searchParams.get('perPage') ?? '10', 10);
    const statusFilterParam = (searchParams.get('status') ?? 'ALL').toUpperCase();
    const typeFilterParam = (searchParams.get('type') ?? 'ALL').toUpperCase();
    const searchQuery = (searchParams.get('search') ?? '').trim().toLowerCase();
    const sortFieldParam = (searchParams.get('sortField') ?? 'openTime') as 'openTime' | 'symbol' | 'pnl' | 'quantity';
    const sortOrderParam = (searchParams.get('sortOrder') ?? 'desc').toLowerCase() as 'asc' | 'desc';

    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
    const perPage = Number.isFinite(perPageParam) && perPageParam > 0 ? Math.min(perPageParam, 100) : 10;

    const allowedStatusFilters = new Set(['ALL', 'PENDING', 'TP', 'SL', 'MANUAL', 'BREAKEVEN', 'MULTIPLE']);
    const statusFilter = allowedStatusFilters.has(statusFilterParam) ? statusFilterParam : 'ALL';

    const allowedTypeFilters = new Set(['ALL', 'BUY', 'SELL']);
    const typeFilter = allowedTypeFilters.has(typeFilterParam) ? typeFilterParam : 'ALL';

    const allowedSortFields = new Set(['openTime', 'symbol', 'pnl', 'quantity']);
    const sortField = allowedSortFields.has(sortFieldParam) ? sortFieldParam : 'openTime';

    const sortOrder = sortOrderParam === 'asc' ? 'asc' : 'desc';

    if (!portfolioId) {
      return Response.json({ error: 'Portfolio ID is required' }, { status: 400 });
    }

    // Verify portfolio belongs to user
    const portfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, portfolioId),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!portfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Fetch user preferences for breakeven configuration
    const preferences = await db.query.userPreferences.findFirst({
      where: eq(userPreferences.userId, clerkUser.id),
      columns: {
        breakevenType: true,
        breakevenFrom: true,
        breakevenTo: true,
      }
    });

    const breakevenSettings = normalizeBreakevenSettings(preferences);

    // Get all trades for the portfolio with related data
    const userTrades = await db.query.trades.findMany({
      where: eq(trades.portfolioId, portfolioId),
      orderBy: [desc(trades.createdAt)],
      with: {
        entries: true,
        takeProfitLevels: true,
        manualCloses: true,
        psychology: true,
        journal: true,
        files: true,
        tradePlaybooks: {
          with: {
            playbook: true,
          },
        },
      }
    });

    const enrichedTrades = userTrades.map(trade => {
      const realized = Number(trade.realizedPnl || '0');
      const fees = Number(trade.totalFees || '0');
      const netPnl = realized - fees;
      const isClosed = trade.status === 'COMPLETED' || trade.status === 'CANCELLED' || trade.status === 'PARTIAL';
      const hasManualCloses = trade.manualCloses && trade.manualCloses.length > 0;
      const hasHitTakeProfits = trade.takeProfitLevels && trade.takeProfitLevels.some(tp => tp.isHit);
      const hasStopLoss = trade.status === 'CANCELLED';
      
      // Check for multiple closing events
      const closingEventCount = [hasManualCloses, hasHitTakeProfits, hasStopLoss].filter(Boolean).length;
      const hasMultipleEvents = closingEventCount > 1;

      let derivedStatus: 'PENDING' | 'TP' | 'SL' | 'MANUAL' | 'BREAKEVEN' | 'MULTIPLE' = 'PENDING';

      if (!isClosed) {
        derivedStatus = 'PENDING';
      } else {
        const breakevenMatch = isBreakevenTrade(
          netPnl,
          {
            initialQuantity: trade.initialQuantity,
            averageEntryPrice: trade.averageEntryPrice,
          },
          breakevenSettings
        );

        if (breakevenMatch) {
          derivedStatus = 'BREAKEVEN';
        } else if (hasMultipleEvents) {
          // If trade has multiple closing events, use MULTIPLE status
          derivedStatus = 'MULTIPLE';
        } else if (trade.status === 'CANCELLED') {
          derivedStatus = 'SL';
        } else if (hasManualCloses && !hasHitTakeProfits) {
          derivedStatus = 'MANUAL';
        } else if (hasHitTakeProfits && !hasManualCloses) {
          derivedStatus = 'TP';
        } else if (netPnl > 0) {
          derivedStatus = 'TP';
        } else if (netPnl < 0) {
          derivedStatus = 'SL';
        } else {
          derivedStatus = 'MANUAL';
        }
      }

      return {
        ...trade,
        derivedStatus,
        netPnl,
      };
    });

    let filteredTrades = enrichedTrades;

    if (typeFilter !== 'ALL') {
      filteredTrades = filteredTrades.filter(trade => trade.type === typeFilter);
    }

    if (statusFilter !== 'ALL') {
      filteredTrades = filteredTrades.filter(trade => trade.derivedStatus === statusFilter);
    }

    if (searchQuery) {
      filteredTrades = filteredTrades.filter(trade => {
        const symbolMatch = trade.symbol?.toLowerCase().includes(searchQuery);
        return symbolMatch;
      });
    }

    filteredTrades.sort((a, b) => {
      let aVal: number | string = 0;
      let bVal: number | string = 0;

      switch (sortField) {
        case 'symbol':
          aVal = a.symbol || '';
          bVal = b.symbol || '';
          break;
        case 'pnl':
          aVal = a.netPnl;
          bVal = b.netPnl;
          break;
        case 'quantity':
          aVal = Number.parseFloat(a.initialQuantity || '0');
          bVal = Number.parseFloat(b.initialQuantity || '0');
          break;
        case 'openTime':
        default:
          aVal = new Date(a.openTime).getTime();
          bVal = new Date(b.openTime).getTime();
          break;
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const totalItems = filteredTrades.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const currentPage = Math.min(page, totalPages);
    const startIndex = (currentPage - 1) * perPage;
    const paginatedTrades = filteredTrades.slice(startIndex, startIndex + perPage);

    return Response.json({
      success: true,
      trades: paginatedTrades,
      pagination: {
        page: currentPage,
        perPage,
        totalPages,
        totalItems,
      }
    });

  } catch (error) {
    console.error('Error fetching trades:', error);
    return Response.json({ 
      error: 'Failed to fetch trades' 
    }, { status: 500 });
  }
}

// POST - Create new trade
export async function POST(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') ?? '';
    let payload: unknown;
    let screenshotFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawPayload = formData.get('payload');

      if (typeof rawPayload !== 'string') {
        return Response.json({ error: 'Missing or invalid payload' }, { status: 400 });
      }

      try {
        payload = JSON.parse(rawPayload);
      } catch (error) {
        console.error('Invalid trade payload JSON:', error);
        return Response.json({ error: 'Invalid payload JSON' }, { status: 400 });
      }

      screenshotFiles = formData
        .getAll('screenshots')
        .filter((value): value is File => value instanceof File && value.size > 0);

      // Validate screenshot files if any
      if (screenshotFiles.length > 0) {
        const imageValidation = await validateImageFiles(screenshotFiles);
        if (!imageValidation.isValid) {
          return Response.json({
            error: 'Invalid image files',
            validationErrors: imageValidation.errors,
          }, { status: 400 });
        }
        screenshotFiles = imageValidation.validFiles;
      }
    } else {
      payload = await request.json();
    }

    const {
      portfolioId,
      symbol,
      type,
      quantity,
      entryPrice,
      fee,
      stopLoss,
      takeProfits = [],
      manualCloses = [],
      executionTime,
      psychology,
      selectedPlaybookIds = [],
      ruleCompletionData = [],
      journal,
    } = (payload ?? {}) as Partial<TradeCreationPayload>;

    if (!portfolioId || !symbol || !type || !quantity || !entryPrice) {
      return Response.json({
        error: 'Missing required fields: portfolioId, symbol, type, quantity, entryPrice',
      }, { status: 400 });
    }

    // Validate fee if provided
    let normalizedFee = '0';
    if (fee) {
      const feeNumber = parseFloat(fee);
      if (isNaN(feeNumber) || feeNumber < 0) {
        return Response.json({
          error: 'Fee must be a valid positive number or zero',
        }, { status: 400 });
      }
      normalizedFee = feeNumber.toFixed(2);
    }

    // Check if user can create more trades this month
    const tradeValidation = await canCreateTrade();
    if (!tradeValidation.canCreate) {
      return Response.json({
        error: tradeValidation.reason || 'Trade limit exceeded',
        upgradeRequired: tradeValidation.upgradeRequired,
        currentCount: tradeValidation.currentCount,
        limit: tradeValidation.limit,
      }, { status: 403 });
    }

    const portfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, portfolioId),
        eq(portfolios.userId, clerkUser.id),
      ),
    });

    if (!portfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    const normalizedStopLoss: StopLossInput | null =
      stopLoss === undefined || stopLoss === null
        ? null
        : typeof stopLoss === 'string'
          ? { price: stopLoss }
          : {
              price: (stopLoss as StopLossRequest).price ?? null,
              isHit: (stopLoss as StopLossRequest).isHit ?? false,
              hitTime: (stopLoss as StopLossRequest).hitTime ?? null,
            };

    const normalizedTakeProfits: TakeProfitInput[] = Array.isArray(takeProfits)
      ? takeProfits.map((tp: TakeProfitRequest) => ({
          price: tp.price,
          quantity: tp.quantity,
          isHit: tp.isHit,
          hitTime: tp.hitTime,
          actualPrice: tp.actualPrice,
        }))
      : [];

    const normalizedManualCloses: ManualCloseInput[] = Array.isArray(manualCloses)
      ? manualCloses.map((mc: ManualCloseRequest) => ({
          price: mc.price,
          quantity: mc.quantity,
          fees: mc.fees,
          executionTime: mc.executionTime,
          reason: mc.reason,
        }))
      : [];

    // Check if user can use advanced features (multi-entry, manual close)
    // Free users can have 1 target and 1 manual close, but need upgrade for more
    if (normalizedTakeProfits.length > 1 || normalizedManualCloses.length > 1) {
      const advancedFeaturesCheck = await canUseAdvancedTradeFeatures();
      if (!advancedFeaturesCheck.canUse) {
        return Response.json({
          error: advancedFeaturesCheck.reason || 'Advanced trading features not available',
          upgradeRequired: advancedFeaturesCheck.upgradeRequired,
        }, { status: 403 });
      }
    }

    // Limit manual closes to 2 per trade (1 for free users, 2 for paid users)
    if (normalizedManualCloses.length > 2) {
      return Response.json({
        error: 'Maximum 2 manual closes are allowed per trade',
        upgradeRequired: 'Upgrade to PRO for unlimited manual closes',
      }, { status: 400 });
    }

    // Limit take profits to 2 per trade (1 for free users, 2 for paid users)
    if (normalizedTakeProfits.length > 2) {
      return Response.json({
        error: 'Maximum 2 take profit targets are allowed per trade',
        upgradeRequired: 'Upgrade to PRO for unlimited take profits',
      }, { status: 400 });
    }

    // Check if user can use psychology tracking
    if (psychology) {
      const psychologyCheck = await canUsePsychologyTracking();
      if (!psychologyCheck.canUse) {
        return Response.json({
          error: psychologyCheck.reason || 'Psychology tracking not available',
          upgradeRequired: psychologyCheck.upgradeRequired,
        }, { status: 403 });
      }
    }

    let computation: TradeComputationResult;

    try {
      computation = prepareTradeComputation({
        symbol,
        type: type.toUpperCase() as 'BUY' | 'SELL',
        quantity,
        entryPrice,
        executionTime,
        stopLoss: normalizedStopLoss,
        takeProfits: normalizedTakeProfits,
        manualCloses: normalizedManualCloses,
      });
    } catch (error) {
      if (error instanceof TradeValidationError) {
        return Response.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }

    const { newTrade, balanceDelta } = await db.transaction(async (tx) => {
      const [tradeRecord] = await tx.insert(trades).values({
        portfolioId,
        symbol: computation.normalizedSymbol,
        type: computation.tradeValues.type,
        initialQuantity: computation.tradeValues.initialQuantity,
        currentQuantity: computation.tradeValues.currentQuantity,
        averageEntryPrice: computation.tradeValues.averageEntryPrice,
        averageExitPrice: computation.tradeValues.averageExitPrice,
        stopLoss: computation.tradeValues.stopLoss,
        status: computation.tradeValues.status,
        realizedPnl: computation.tradeValues.realizedPnl,
        unrealizedPnl: computation.tradeValues.unrealizedPnl,
        totalFees: '0',
        fee: normalizedFee,
        openTime: computation.tradeExecutionTime,
        closeTime: computation.tradeValues.closeTime,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).returning();

      await tx.insert(tradeEntries).values({
        tradeId: tradeRecord.id,
        ...computation.initialEntry,
      });

      if (computation.exitEntries.length > 0) {
        await tx.insert(tradeEntries).values(
          computation.exitEntries.map((entry) => ({
            tradeId: tradeRecord.id,
            ...entry,
          })),
        );
      }

      if (computation.takeProfitLevels.length > 0) {
        await tx.insert(takeProfitLevels).values(
          computation.takeProfitLevels.map((level) => ({
            tradeId: tradeRecord.id,
            ...level,
          })),
        );
      }

      if (computation.manualCloses.length > 0) {
        await tx.insert(manualClosesTable).values(
          computation.manualCloses.map((close) => ({
            tradeId: tradeRecord.id,
            ...close,
          })),
        );
      }

      if (psychology) {
        const psychologyData = {
          tradeId: tradeRecord.id,
          emotionBefore: psychology.emotionBefore?.trim() || null,
          emotionAfter: psychology.emotionAfter?.trim() || null,
          confidenceLevel: psychology.confidenceLevel ? (typeof psychology.confidenceLevel === 'number' ? psychology.confidenceLevel : parseInt(psychology.confidenceLevel.toString())) : null,
          wasPlanned: psychology.wasPlanned ?? true,
          followedRules: psychology.followedRules ?? true,
          marketCondition: psychology.marketCondition?.trim() || null,
          createdAt: new Date(),
        };

        await tx.insert(tradePsychology).values(psychologyData);
      }

      if (selectedPlaybookIds && selectedPlaybookIds.length > 0) {
        const tradePlaybookData = selectedPlaybookIds.map((playbookId: string) => {
          const playbookRuleData = ruleCompletionData.find((data: RuleCompletionData) => data.playbookId === playbookId);

          return {
            tradeId: tradeRecord.id,
            playbookId,
            ruleCompletions: playbookRuleData ? JSON.stringify(playbookRuleData.completions) : null,
            overallCompliance: playbookRuleData ? playbookRuleData.overallCompliance : null,
            complianceNotes: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
        });

        await tx.insert(tradePlaybooks).values(tradePlaybookData);
      }

      // Insert journal data if provided
      if (journal && (journal.journalEntry || journal.quickNotes || journal.lessonsLearned || journal.whatWentWell || journal.whatToImprove)) {
        const journalData = {
          tradeId: tradeRecord.id,
          journalEntry: journal.journalEntry?.trim() || null,
          quickNotes: journal.quickNotes?.trim() || null,
          lessonsLearned: journal.lessonsLearned?.trim() || null,
          whatWentWell: journal.whatWentWell?.trim() || null,
          whatToImprove: journal.whatToImprove?.trim() || null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        await tx.insert(tradeJournal).values(journalData);
      }

      const delta = Number(computation.realizedPnlNumber.toFixed(2));

      return { newTrade: tradeRecord, balanceDelta: delta };
    });

    if (screenshotFiles.length > 0) {
      // Check if user can upload images based on their plan
      const user = await db.query.users.findFirst({
        where: eq(users.id, clerkUser.id),
        columns: {
          storageUsed: true,
          storageLimit: true,
        },
      });

      if (!user || user.storageLimit === 0) {
        await db.delete(trades).where(eq(trades.id, newTrade.id));
        return Response.json({
          error: 'Image upload is not available on your plan',
          upgradeRequired: 'Upgrade to STARTER or PRO to upload images',
        }, { status: 403 });
      }

      // Calculate total file size
      const totalFileSize = screenshotFiles.reduce((total, file) => total + file.size, 0);

      // Check if user has enough storage space
      if (user.storageUsed + totalFileSize > user.storageLimit) {
        await db.delete(trades).where(eq(trades.id, newTrade.id));
        return Response.json({
          error: 'Not enough storage space for image upload',
          upgradeRequired: 'Upgrade to PRO for more storage space',
        }, { status: 403 });
      }

      try {
        await uploadTradeScreenshots({
          userId: clerkUser.id,
          tradeId: newTrade.id,
          files: screenshotFiles,
        });
      } catch (error) {
        console.error('Failed to upload trade screenshots:', error);
        await db.delete(trades).where(eq(trades.id, newTrade.id));

        return Response.json({
          error: error instanceof Error ? error.message : 'Failed to upload trade screenshots',
        }, { status: 500 });
      }
    }

    const createdTrade = await db.query.trades.findFirst({
      where: eq(trades.id, newTrade.id),
      with: {
        entries: true,
        takeProfitLevels: true,
        manualCloses: true,
        files: true,
        tradePlaybooks: {
          with: {
            playbook: true,
          },
        },
      },
    });

    if (balanceDelta !== 0) {
      await incrementPortfolioBalance(db, portfolioId, balanceDelta);
    }

    return Response.json({
      success: true,
      message: 'Trade created successfully',
      trade: createdTrade,
    });
  } catch (error) {
    console.error('Error creating trade:', error);
    return Response.json({
      error: 'Failed to create trade',
    }, { status: 500 });
  }
}
