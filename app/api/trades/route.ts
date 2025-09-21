import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios, tradeEntries, takeProfitLevels, tradePsychology, tradePlaybooks, manualCloses as manualClosesTable, userPreferences } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { PnLCalculator } from '@/lib/utils/pnl-calculator';
import { normalizeBreakevenSettings, isBreakevenTrade } from '@/lib/utils/breakeven';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { uploadTradeScreenshots } from '@/lib/storage/trade-files';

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
  notes?: string;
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
  notes?: string;
}

interface PsychologyPayload {
  emotionBefore?: string | null;
  emotionAfter?: string | null;
  confidenceLevel?: string | number | null;
  wasPlanned?: boolean;
  followedRules?: boolean;
  marketCondition?: string | null;
}

interface TradeCreationPayload {
  portfolioId: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  quantity: string;
  entryPrice: string;
  stopLoss?: string | StopLossRequest | null;
  takeProfits?: TakeProfitRequest[];
  manualCloses?: ManualCloseRequest[];
  executionTime?: string;
  notes?: string | null;
  psychology?: PsychologyPayload;
  selectedPlaybookIds?: string[];
  ruleCompletionData?: RuleCompletionData[];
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

    const allowedStatusFilters = new Set(['ALL', 'PENDING', 'TP', 'SL', 'MANUAL', 'BREAKEVEN']);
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

      let derivedStatus: 'PENDING' | 'TP' | 'SL' | 'MANUAL' | 'BREAKEVEN' = 'PENDING';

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
        } else if (trade.status === 'CANCELLED') {
          derivedStatus = 'SL';
        } else if (hasManualCloses && !hasHitTakeProfits) {
          derivedStatus = 'MANUAL';
        } else if (hasHitTakeProfits && !hasManualCloses) {
          derivedStatus = 'TP';
        } else if (hasManualCloses && hasHitTakeProfits) {
          derivedStatus = netPnl >= 0 ? 'TP' : 'MANUAL';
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
        const notesMatch = trade.notes?.toLowerCase().includes(searchQuery);
        return symbolMatch || notesMatch;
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
    } else {
      payload = await request.json();
    }

    const {
      portfolioId,
      symbol,
      type,
      quantity,
      entryPrice,
      stopLoss,
      takeProfits = [],
      manualCloses = [],
      executionTime,
      notes,
      psychology,
      selectedPlaybookIds = [],
      ruleCompletionData = []
    } = (payload ?? {}) as Partial<TradeCreationPayload>;

    // Validate required fields
    if (!portfolioId || !symbol || !type || !quantity || !entryPrice) {
      return Response.json({ 
        error: 'Missing required fields: portfolioId, symbol, type, quantity, entryPrice' 
      }, { status: 400 });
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

    // Validate trade type
    if (!['BUY', 'SELL'].includes(type)) {
      return Response.json({ error: 'Invalid trade type' }, { status: 400 });
    }

    // Validate quantities and prices
    const parsedQuantity = parseFloat(quantity);
    const parsedEntryPrice = parseFloat(entryPrice);

    // Handle stop loss data structure
    let parsedStopLoss: number | null = null;
    let stopLossIsHit = false;
    let stopLossHitTime: Date | null = null;

    if (stopLoss) {
      if (typeof stopLoss === 'string') {
        // Legacy format - just a price string
        parsedStopLoss = parseFloat(stopLoss);
      } else if (typeof stopLoss === 'object' && stopLoss.price) {
        // New format - object with price, isHit, hitTime
        parsedStopLoss = parseFloat((stopLoss as StopLossRequest).price);
        stopLossIsHit = (stopLoss as StopLossRequest).isHit || false;
        stopLossHitTime = (stopLoss as StopLossRequest).hitTime ? new Date((stopLoss as StopLossRequest).hitTime!) : null;
      }
    }

    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      return Response.json({ error: 'Invalid quantity' }, { status: 400 });
    }

    if (isNaN(parsedEntryPrice) || parsedEntryPrice <= 0) {
      return Response.json({ error: 'Invalid entry price' }, { status: 400 });
    }

    if (parsedStopLoss && (isNaN(parsedStopLoss) || parsedStopLoss <= 0)) {
      return Response.json({ error: 'Invalid stop loss' }, { status: 400 });
    }

    const tradeExecutionTime = executionTime ? new Date(executionTime) : new Date();

    // Calculate trade status and PnL based on conditions
    let tradeStatus: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED' = 'PENDING';
    let realizedPnl = 0;
    const unrealizedPnl = 0;
    let currentQuantity = parsedQuantity;
    let closeTime: Date | null = null;
    let averageExitPrice: number | null = null;

    // Calculate total closed quantity from TP and manual closes
    let totalClosedQuantity = 0;
    let totalClosedValue = 0;
    let latestCloseTime: Date | null = null;

    // Check if any TP levels are hit (have datetime)
    const hitTakeProfits = takeProfits.filter((tp: TakeProfitRequest) => tp.isHit && tp.hitTime);
    for (const tp of hitTakeProfits) {
      const tpQuantity = parseFloat(tp.quantity);
      const tpPrice = parseFloat(tp.actualPrice || tp.price);
      totalClosedQuantity += tpQuantity;
      totalClosedValue += tpQuantity * tpPrice;

      const tpTime = new Date(tp.hitTime!);
      if (!latestCloseTime || tpTime > latestCloseTime) {
        latestCloseTime = tpTime;
      }
    }

    // Check if any manual closes have datetime
    const executedManualCloses = manualCloses.filter((mc: ManualCloseRequest) => mc.executionTime);
    for (const mc of executedManualCloses) {
      const mcQuantity = parseFloat(mc.quantity);
      const mcPrice = parseFloat(mc.price);
      totalClosedQuantity += mcQuantity;
      totalClosedValue += mcQuantity * mcPrice;

      const mcTime = new Date(mc.executionTime!);
      if (!latestCloseTime || mcTime > latestCloseTime) {
        latestCloseTime = mcTime;
      }
    }

    // Check if stop loss is hit
    const isStopLossHit = stopLossIsHit && stopLossHitTime;

    // Calculate status and PnL
    if (isStopLossHit) {
      // Stop loss hit - trade is cancelled (loss)
      tradeStatus = 'CANCELLED';
      closeTime = stopLossHitTime;
      currentQuantity = 0;
      // Calculate PnL using proper forex calculation
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: symbol.toUpperCase().trim(),
          tradeType: type,
          lotSize: parsedQuantity,
          entryPrice: parsedEntryPrice,
          exitPrice: parsedStopLoss!,
          fees: 0
        });
        realizedPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
        realizedPnl = (parsedStopLoss! - parsedEntryPrice) * parsedQuantity * (type === 'BUY' ? 1 : -1);
      }
      averageExitPrice = parsedStopLoss!;
    } else if (totalClosedQuantity > 0) {
      currentQuantity = Math.max(parsedQuantity - totalClosedQuantity, 0);

      if (totalClosedQuantity > 0) {
        averageExitPrice = totalClosedValue / totalClosedQuantity;
      }

      if (averageExitPrice !== null) {
        try {
          const pnlResult = PnLCalculator.calculatePnL({
            symbol: symbol.toUpperCase().trim(),
            tradeType: type,
            lotSize: totalClosedQuantity,
            entryPrice: parsedEntryPrice,
            exitPrice: averageExitPrice,
            fees: 0
          });
          realizedPnl = pnlResult.pnl;
        } catch (error) {
          console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
          realizedPnl = (averageExitPrice - parsedEntryPrice) * totalClosedQuantity * (type === 'BUY' ? 1 : -1);
        }
      }

      if (currentQuantity === 0) {
        tradeStatus = 'COMPLETED';
        closeTime = latestCloseTime;
      } else {
        tradeStatus = 'PARTIAL';
        // For remaining quantity, we can't calculate unrealized PnL without current market price
        // unrealizedPnl would need current market price vs entry price for remaining quantity
      }
    }

    // Create the trade
    const [newTrade] = await db.insert(trades).values({
      portfolioId,
      symbol: symbol.toUpperCase().trim(),
      type,
      initialQuantity: parsedQuantity.toString(),
      currentQuantity: currentQuantity.toString(),
      averageEntryPrice: parsedEntryPrice.toString(),
      averageExitPrice: averageExitPrice?.toString() || null,
      stopLoss: parsedStopLoss?.toString() || null,
      status: tradeStatus,
      realizedPnl: realizedPnl.toString(),
      unrealizedPnl: unrealizedPnl.toString(),
      totalFees: '0',
      notes: notes?.trim() || null,
      openTime: tradeExecutionTime,
      closeTime: closeTime,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    // Create initial entry
    await db.insert(tradeEntries).values({
      tradeId: newTrade.id,
      type: 'ENTRY',
      quantity: parsedQuantity.toString(),
      price: parsedEntryPrice.toString(),
      fees: '0',
      executionTime: tradeExecutionTime,
      createdAt: new Date(),
    });

    // Create take profit levels if provided
    if (takeProfits && takeProfits.length > 0) {
      const tpLevels = takeProfits.map((tp: TakeProfitRequest, index: number) => ({
        tradeId: newTrade.id,
        level: index + 1,
        price: parseFloat(tp.price).toString(),
        quantity: parseFloat(tp.quantity).toString(),
        isHit: tp.isHit || false,
        hitTime: tp.isHit && tp.hitTime ? new Date(tp.hitTime) : null,
        actualPrice: tp.isHit && tp.actualPrice ? parseFloat(tp.actualPrice).toString() : null,
        createdAt: new Date(),
      }));

      await db.insert(takeProfitLevels).values(tpLevels);
    }

    // Create exit entries for hit TPs
    if (hitTakeProfits.length > 0) {
      const tpExitEntries = hitTakeProfits.map((tp: TakeProfitRequest) => {
        const tpQuantity = parseFloat(tp.quantity);
        const tpPrice = parseFloat(tp.actualPrice || tp.price);
        // Calculate PnL using proper forex calculation
        let exitPnl: number;
        try {
          const pnlResult = PnLCalculator.calculatePnL({
            symbol: symbol.toUpperCase().trim(),
            tradeType: type,
            lotSize: tpQuantity,
            entryPrice: parsedEntryPrice,
            exitPrice: tpPrice,
            fees: 0
          });
          exitPnl = pnlResult.pnl;
        } catch (error) {
          console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
          exitPnl = (tpPrice - parsedEntryPrice) * tpQuantity * (type === 'BUY' ? 1 : -1);
        }

        return {
          tradeId: newTrade.id,
          type: 'EXIT' as const,
          quantity: tpQuantity.toString(),
          price: tpPrice.toString(),
          fees: '0',
          pnl: exitPnl.toString(),
          executionTime: new Date(tp.hitTime!),
          notes: `Take profit hit`,
          createdAt: new Date(),
        };
      });

      await db.insert(tradeEntries).values(tpExitEntries);
    }

    // Create manual closes if provided  
    if (manualCloses && manualCloses.length > 0) {
      // Filter out any invalid manual closes
      const validManualCloses = manualCloses.filter((close: ManualCloseRequest) => 
        close.price && close.quantity && parseFloat(close.price) > 0 && parseFloat(close.quantity) > 0
      );

      if (validManualCloses.length > 0) {
        const manualClosesData = validManualCloses.map((close: ManualCloseRequest) => ({
          tradeId: newTrade.id,
          price: parseFloat(close.price).toString(),
          quantity: parseFloat(close.quantity).toString(),
          fees: close.fees ? parseFloat(close.fees).toString() : '0',
          executionTime: close.executionTime ? new Date(close.executionTime) : new Date(),
          reason: close.reason?.trim() || null,
          notes: close.notes?.trim() || null,
          createdAt: new Date(),
        }));

        await db.insert(manualClosesTable).values(manualClosesData);
        
        // Create exit entries for executed manual closes  
        // Use validManualCloses which have executionTime (executed closes)
        const executedCloses = validManualCloses.filter((mc: ManualCloseRequest) => mc.executionTime);
        if (executedCloses.length > 0) {
          const mcExitEntries = executedCloses.map((mc: ManualCloseRequest) => {
            const mcQuantity = parseFloat(mc.quantity);
            const mcPrice = parseFloat(mc.price);
            // Calculate PnL using proper forex calculation
            let exitPnl: number;
            try {
              const pnlResult = PnLCalculator.calculatePnL({
                symbol: symbol.toUpperCase().trim(),
                tradeType: type,
                lotSize: mcQuantity,
                entryPrice: parsedEntryPrice,
                exitPrice: mcPrice,
                fees: mc.fees ? parseFloat(mc.fees) : 0
              });
              exitPnl = pnlResult.pnl;
            } catch (error) {
              console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
              exitPnl = (mcPrice - parsedEntryPrice) * mcQuantity * (type === 'BUY' ? 1 : -1);
            }

            return {
              tradeId: newTrade.id,
              type: 'EXIT' as const,
              quantity: mcQuantity.toString(),
              price: mcPrice.toString(),
              fees: mc.fees ? parseFloat(mc.fees).toString() : '0',
              pnl: exitPnl.toString(),
              executionTime: new Date(mc.executionTime!),
              notes: mc.reason || 'Manual close',
              createdAt: new Date(),
            };
          });

          await db.insert(tradeEntries).values(mcExitEntries);
        }
      }
    }

    // Create exit entry for stop loss if hit
    if (isStopLossHit) {
      // Calculate PnL using proper forex calculation
      let slExitPnl: number;
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: symbol.toUpperCase().trim(),
          tradeType: type,
          lotSize: parsedQuantity,
          entryPrice: parsedEntryPrice,
          exitPrice: parsedStopLoss!,
          fees: 0
        });
        slExitPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
        slExitPnl = (parsedStopLoss! - parsedEntryPrice) * parsedQuantity * (type === 'BUY' ? 1 : -1);
      }

      await db.insert(tradeEntries).values({
        tradeId: newTrade.id,
        type: 'EXIT',
        quantity: parsedQuantity.toString(),
        price: parsedStopLoss!.toString(),
        fees: '0',
        pnl: slExitPnl.toString(),
        executionTime: stopLossHitTime!,
        notes: 'Stop loss hit',
        createdAt: new Date(),
      });
    }

    // Create psychology data if provided
    if (psychology) {
      const psychologyData = {
        tradeId: newTrade.id,
        emotionBefore: psychology.emotionBefore?.trim() || null,
        emotionAfter: psychology.emotionAfter?.trim() || null,
        confidenceLevel: psychology.confidenceLevel ? parseInt(psychology.confidenceLevel) : null,
        wasPlanned: psychology.wasPlanned ?? true,
        followedRules: psychology.followedRules ?? true,
        marketCondition: psychology.marketCondition?.trim() || null,
        createdAt: new Date(),
      };

      await db.insert(tradePsychology).values(psychologyData);
    }

    // Create trade-playbook relationships if playbooks are selected
    if (selectedPlaybookIds && selectedPlaybookIds.length > 0) {
      const tradePlaybookData = selectedPlaybookIds.map((playbookId: string) => {
        // Find rule completion data for this playbook
        const playbookRuleData = ruleCompletionData.find((data: RuleCompletionData) => data.playbookId === playbookId);
        
        return {
          tradeId: newTrade.id,
          playbookId,
          ruleCompletions: playbookRuleData ? JSON.stringify(playbookRuleData.completions) : null,
          overallCompliance: playbookRuleData ? playbookRuleData.overallCompliance : null,
          complianceNotes: playbookRuleData ? playbookRuleData.notes : null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      });

      await db.insert(tradePlaybooks).values(tradePlaybookData);
    }

    if (screenshotFiles.length > 0) {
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

    // Return the created trade with all related data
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
      }
    });

    const balanceDelta = Number(realizedPnl.toFixed(2));
    if (balanceDelta !== 0) {
      await incrementPortfolioBalance(db, portfolioId, balanceDelta);
    }

    return Response.json({
      success: true,
      message: 'Trade created successfully',
      trade: createdTrade
    });

  } catch (error) {
    console.error('Error creating trade:', error);
    return Response.json({ 
      error: 'Failed to create trade' 
    }, { status: 500 });
  }
}
