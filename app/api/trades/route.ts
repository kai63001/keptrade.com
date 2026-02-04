import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios, users, tradeEntries, takeProfitLevels, tradePsychology, tradePlaybooks, manualCloses as manualClosesTable, userPreferences, tradeJournal } from '@/lib/db/schema';
import { eq, and, desc, asc, sql, ilike, count, inArray } from 'drizzle-orm';
import { normalizeBreakevenSettings, isBreakevenTrade } from '@/lib/utils/breakeven';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { uploadTradeScreenshots } from '@/lib/storage/trade-files';
import { prepareTradeComputation, TradeValidationError, type StopLossInput, type TakeProfitInput, type ManualCloseInput, type TradeComputationResult } from '@/lib/trades/calculations';
import { canCreateTrade, canUseAdvancedTradeFeatures, canUsePsychologyTracking, canUseTakeProfits } from '@/lib/utils/trade-validation';
import { validateImageFiles } from '@/lib/utils/image-validation';
import { JOURNAL_FIELD_LIMITS } from '@/lib/constants/journal';
import { checkRateLimit } from '@/lib/utils/rate-limit';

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
  totalFees?: string;
  stopLoss?: string | StopLossRequest | null;
  takeProfits?: TakeProfitRequest[];
  manualCloses?: ManualCloseRequest[];
  executionTime?: string;
  psychology?: PsychologyPayload;
  selectedPlaybookIds?: string[];
  ruleCompletionData?: RuleCompletionData[];
  journal?: JournalPayload;
}

/**
 * Return a paginated list of trades for the authenticated user's portfolio.
 *
 * Processes query parameters (portfolioId, page, perPage, status, type, search, sortField, sortOrder),
 * computes derived status and net PnL per trade, applies filtering/sorting/pagination, and returns
 * enriched trade records with related data.
 *
 * @param request - Incoming HTTP request whose URL search params control filtering, sorting, and pagination.
 * @returns An HTTP Response with a JSON body containing:
 *          - `success`: `true` on success,
 *          - `trades`: array of trade objects (includes derivedStatus, netPnl, hasMultipleEvents and related entities),
 *          - `pagination`: object with `page`, `perPage`, `totalPages`, and `totalItems`.
 */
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
    const conditions = [eq(trades.portfolioId, portfolioId)];

    if (typeFilter !== 'ALL') {
      conditions.push(eq(trades.type, typeFilter as 'BUY' | 'SELL'));
    }

    if (searchQuery) {
      conditions.push(ilike(trades.symbol, `%${searchQuery.toUpperCase()}%`));
    }

    const baseWhere = conditions.length > 1 ? and(...conditions) : conditions[0];

    const totalBaseCountResult = await db
      .select({ count: count() })
      .from(trades)
      .where(baseWhere);
    const totalBaseCount = Number(totalBaseCountResult[0]?.count ?? 0);

    const sortExpressions = (() => {
      switch (sortField) {
        case 'symbol':
          return [sortOrder === 'asc' ? asc(trades.symbol) : desc(trades.symbol)];
        case 'pnl': {
          const expression = sql`(COALESCE(${trades.realizedPnl}, '0')::numeric - COALESCE(${trades.totalFees}, '0')::numeric)`;
          return [sortOrder === 'asc' ? sql`${expression} ASC` : sql`${expression} DESC`, desc(trades.createdAt)];
        }
        case 'quantity':
          return [sortOrder === 'asc' ? asc(trades.initialQuantity) : desc(trades.initialQuantity)];
        case 'openTime':
        default:
          return [sortOrder === 'asc' ? asc(trades.openTime) : desc(trades.openTime)];
      }
    })();

    const batchSize = Math.max(perPage * 3, 25);

    let offset = 0;
    let matchingCount = 0;
    const allSummaries: Array<{
      id: string;
      netPnl: number;
      derivedStatus: 'PENDING' | 'TP' | 'SL' | 'MANUAL' | 'BREAKEVEN' | 'MULTIPLE';
      hasMultipleEvents: boolean;
      base: {
        symbol: string;
        type: 'BUY' | 'SELL';
        status: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED';
        initialQuantity: string;
        averageEntryPrice: string | null;
        averageExitPrice: string | null;
        totalFees: string | null;
        realizedPnl: string | null;
        unrealizedPnl: string | null;
        openTime: Date;
        closeTime: Date | null;
      };
    }> = [];

    while (offset < totalBaseCount) {
      const batch = await db
        .select({
          id: trades.id,
          symbol: trades.symbol,
          type: trades.type,
          status: trades.status,
          initialQuantity: trades.initialQuantity,
          averageEntryPrice: trades.averageEntryPrice,
          averageExitPrice: trades.averageExitPrice,
          totalFees: trades.totalFees,
          realizedPnl: trades.realizedPnl,
          unrealizedPnl: trades.unrealizedPnl,
          openTime: trades.openTime,
          closeTime: trades.closeTime,
          manualClosesCount: sql<number>`(
            SELECT COUNT(*) FROM manual_closes
            WHERE manual_closes.trade_id = ${trades.id}
          )`,
          hitTakeProfitCount: sql<number>`(
            SELECT COUNT(*) FROM take_profit_levels
            WHERE take_profit_levels.trade_id = ${trades.id}
              AND take_profit_levels.is_hit = true
          )`,
        })
        .from(trades)
        .where(baseWhere)
        .orderBy(...sortExpressions)
        .limit(batchSize)
        .offset(offset);

      if (batch.length === 0) {
        break;
      }

      for (const record of batch) {
        const realized = Number(record.realizedPnl || '0');
        const fees = Number(record.totalFees || '0');
        const netPnl = realized - fees;
        const isClosed = record.status === 'COMPLETED' || record.status === 'CANCELLED' || record.status === 'PARTIAL';
        const hasManualCloses = Number(record.manualClosesCount || 0) > 0;
        const hasHitTakeProfits = Number(record.hitTakeProfitCount || 0) > 0;
        const hasStopLoss = record.status === 'CANCELLED';
        const closingEventCount = [hasManualCloses, hasHitTakeProfits, hasStopLoss].filter(Boolean).length;
        const hasMultipleEvents = closingEventCount > 1;

        let derivedStatus: 'PENDING' | 'TP' | 'SL' | 'MANUAL' | 'BREAKEVEN' | 'MULTIPLE' = 'PENDING';

        if (!isClosed) {
          derivedStatus = 'PENDING';
        } else {
          const breakevenMatch = isBreakevenTrade(
            netPnl,
            {
              initialQuantity: record.initialQuantity,
              averageEntryPrice: record.averageEntryPrice,
            },
            breakevenSettings
          );

          if (breakevenMatch) {
            derivedStatus = 'BREAKEVEN';
          } else if (hasMultipleEvents) {
            derivedStatus = 'MULTIPLE';
          } else if (record.status === 'CANCELLED') {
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

        const statusMatches = statusFilter === 'ALL' || derivedStatus === statusFilter;
        if (!statusMatches) {
          continue;
        }

        matchingCount += 1;
        allSummaries.push({
          id: record.id,
          netPnl,
          derivedStatus,
          hasMultipleEvents,
          base: {
            symbol: record.symbol,
            type: record.type,
            status: record.status,
            initialQuantity: record.initialQuantity,
            averageEntryPrice: record.averageEntryPrice,
            averageExitPrice: record.averageExitPrice,
            totalFees: record.totalFees,
            realizedPnl: record.realizedPnl,
            unrealizedPnl: record.unrealizedPnl,
            openTime: record.openTime,
            closeTime: record.closeTime,
          },
        });
      }

      offset += batchSize;
    }

    const totalItems = matchingCount;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const currentPage = Math.min(page, totalPages);
    const startIndex = (currentPage - 1) * perPage;
    const pageSummaries = allSummaries.slice(startIndex, startIndex + perPage);

    const pageIds = pageSummaries.map((summary) => summary.id);
    let paginatedTrades: unknown[] = [];

    if (pageIds.length > 0) {
      const details = await db.query.trades.findMany({
        where: inArray(trades.id, pageIds),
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
        },
      });

      const detailMap = new Map(details.map((detail) => [detail.id, detail]));
      paginatedTrades = pageSummaries
        .map((summary) => {
          const detail = detailMap.get(summary.id);
          if (!detail) return null;
          return {
            ...detail,
            ...summary.base,
            derivedStatus: summary.derivedStatus,
            netPnl: summary.netPnl,
            hasMultipleEvents: summary.hasMultipleEvents,
          };
        })
        .filter((value): value is NonNullable<typeof value> => value !== null);
    } else {
      paginatedTrades = [];
    }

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

/**
 * Handle HTTP POST requests to create a new trade for the authenticated user.
 *
 * Validates and normalizes payload (supports JSON and multipart/form-data with optional screenshots), enforces rate limits and feature gating, computes trade values, persists the trade and related records in a transaction, optionally uploads screenshots (with storage quota checks), and returns the created trade and pagination metadata where applicable.
 *
 * @param request - The incoming HTTP Request containing the trade payload and optional files
 * @returns A Response containing `{ success: true, message: 'Trade created successfully', trade }` on success, or an error object and an appropriate HTTP status code on failure
 */
export async function POST(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const RATE_LIMIT_WINDOW = 60_000; // 1 minute
    const RATE_LIMIT_MAX = 30;
    if (!checkRateLimit(clerkUser.id, 'trade:create', RATE_LIMIT_MAX, RATE_LIMIT_WINDOW)) {
      return Response.json({
        error: 'Too many trade creations. Please slow down and try again shortly.',
      }, { status: 429 });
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
      totalFees,
      stopLoss,
      takeProfits = [],
      manualCloses = [],
      executionTime,
      psychology,
      selectedPlaybookIds = [],
      ruleCompletionData = [],
      journal,
    } = (payload ?? {}) as Partial<TradeCreationPayload>;

    const validationErrors: string[] = [];

    const sanitizeString = (value: unknown, label: string, options?: { maxLength?: number; allowEmpty?: boolean }) => {
      if (typeof value !== 'string') {
        return '';
      }
      const trimmed = value.trim();
      if (!options?.allowEmpty && trimmed.length === 0) {
        return '';
      }
      if (options?.maxLength && trimmed.length > options.maxLength) {
        validationErrors.push(`${label} must be ${options.maxLength} characters or fewer.`);
        return trimmed.slice(0, options.maxLength);
      }
      return trimmed;
    };

    const sanitizeJournalField = (value: unknown, key: keyof typeof JOURNAL_FIELD_LIMITS) => {
      const trimmed = typeof value === 'string' ? value.trim() : '';
      if (!trimmed) {
        return null;
      }
      const limit = JOURNAL_FIELD_LIMITS[key];
      if (trimmed.length > limit) {
        validationErrors.push(`Journal field "${key}" exceeds ${limit} characters.`);
        return trimmed.slice(0, limit);
      }
      return trimmed;
    };

    const clampConfidence = (value: unknown) => {
      if (typeof value === 'number' && Number.isFinite(value)) {
        return Math.min(Math.max(Math.round(value), 0), 10);
      }
      if (typeof value === 'string') {
        const parsed = Number.parseInt(value, 10);
        if (Number.isFinite(parsed)) {
          return Math.min(Math.max(parsed, 0), 10);
        }
      }
      return null;
    };

    const parseDecimal = (raw: unknown, label: string, { min = 0, max = 1_000_000_000, allowZero = false }: { min?: number; max?: number; allowZero?: boolean }) => {
      if (raw === undefined || raw === null || raw === '') {
        return null;
      }
      const valueNumber = typeof raw === 'number' ? raw : parseFloat(String(raw));
      if (!Number.isFinite(valueNumber)) {
        validationErrors.push(`${label} must be a valid number.`);
        return null;
      }
      if ((!allowZero && valueNumber <= min) || (allowZero && valueNumber < min)) {
        validationErrors.push(`${label} must be greater than ${allowZero ? 'or equal to ' : ''}${min}.`);
      }
      if (Math.abs(valueNumber) > max) {
        validationErrors.push(`${label} is too large.`);
      }
      return valueNumber;
    };

    if (!portfolioId || !symbol || !type || !quantity || !entryPrice) {
      return Response.json({
        error: 'Missing required fields: portfolioId, symbol, type, quantity, entryPrice',
      }, { status: 400 });
    }

    const normalizedSymbol = sanitizeString(symbol, 'Symbol', { maxLength: 32 });
    if (!normalizedSymbol) {
      validationErrors.push('Symbol is required.');
    }
    const normalizedType = type.toUpperCase();

    if (normalizedType !== 'BUY' && normalizedType !== 'SELL') {
      validationErrors.push('Trade type must be BUY or SELL.');
    }

    const quantityNumber = parseDecimal(quantity, 'Quantity', { min: 0, max: 1_000_000_000 });
    const entryPriceNumber = parseDecimal(entryPrice, 'Entry price', { min: 0, max: 1_000_000 });

    const normalizedQuantity = quantityNumber !== null ? quantityNumber.toString() : String(quantity);
    const normalizedEntryPrice = entryPriceNumber !== null ? entryPriceNumber.toString() : String(entryPrice);

    let normalizedFee = '0';
    if (totalFees !== undefined && totalFees !== null && totalFees !== '') {
      const feeNumber = parseDecimal(totalFees, 'Fees', { min: 0, max: 1_000_000, allowZero: true });
      if (feeNumber !== null) {
        normalizedFee = feeNumber.toFixed(2);
      }
    }

    const sanitizedPsychology = psychology ? {
      emotionBefore: sanitizeString(psychology.emotionBefore, 'Emotion before trade', { maxLength: 60, allowEmpty: true }) || null,
      emotionAfter: sanitizeString(psychology.emotionAfter, 'Emotion after trade', { maxLength: 60, allowEmpty: true }) || null,
      confidenceLevel: clampConfidence(psychology.confidenceLevel),
      wasPlanned: typeof psychology.wasPlanned === 'boolean' ? psychology.wasPlanned : true,
      followedRules: typeof psychology.followedRules === 'boolean' ? psychology.followedRules : true,
      marketCondition: sanitizeString(psychology.marketCondition, 'Market condition', { maxLength: 120, allowEmpty: true }) || null,
    } : undefined;

    const sanitizedJournal = journal ? {
      journalEntry: sanitizeJournalField(journal.journalEntry, 'journalEntry'),
      quickNotes: sanitizeJournalField(journal.quickNotes, 'quickNotes'),
      lessonsLearned: sanitizeJournalField(journal.lessonsLearned, 'lessonsLearned'),
      whatWentWell: sanitizeJournalField(journal.whatWentWell, 'whatWentWell'),
      whatToImprove: sanitizeJournalField(journal.whatToImprove, 'whatToImprove'),
    } : undefined;

    if (validationErrors.length > 0) {
      return Response.json({ error: 'Validation failed', details: validationErrors }, { status: 400 });
    }

    // Validate totalFees if provided
    // normalizedFee already set above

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

    if (typeof stopLoss === 'string') {
      parseDecimal(stopLoss, 'Stop loss price', { min: 0, max: 1_000_000 });
    } else if (stopLoss && typeof stopLoss === 'object' && 'price' in stopLoss && stopLoss.price) {
      parseDecimal(stopLoss.price, 'Stop loss price', { min: 0, max: 1_000_000 });
    }

    if (Array.isArray(takeProfits)) {
      takeProfits.forEach((tp, index) => {
        parseDecimal(tp.price, `Take profit ${index + 1} price`, { min: 0, max: 1_000_000 });
        parseDecimal(tp.quantity, `Take profit ${index + 1} quantity`, { min: 0, max: 1_000_000_000 });
      });
    }

    if (Array.isArray(manualCloses)) {
      manualCloses.forEach((mc, index) => {
        parseDecimal(mc.price, `Manual close ${index + 1} price`, { min: 0, max: 1_000_000 });
        parseDecimal(mc.quantity, `Manual close ${index + 1} quantity`, { min: 0, max: 1_000_000_000 });
        if (mc.fees !== undefined && mc.fees !== null && mc.fees !== '') {
          parseDecimal(mc.fees, `Manual close ${index + 1} fees`, { min: 0, max: 1_000_000, allowZero: true });
        }
      });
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
      ? manualCloses.map((mc: ManualCloseRequest, index) => ({
          price: mc.price,
          quantity: mc.quantity,
          fees: mc.fees,
          executionTime: mc.executionTime,
          reason: sanitizeString(mc.reason, `Manual close ${index + 1} reason`, { maxLength: 200, allowEmpty: true }) || undefined,
        }))
      : [];

    // Check if user can use manual closes (advanced feature)
    if (normalizedManualCloses.length > 0) {
      const advancedFeaturesCheck = await canUseAdvancedTradeFeatures();
      if (!advancedFeaturesCheck.canUse) {
        return Response.json({
          error: advancedFeaturesCheck.reason || 'Manual close features not available',
          upgradeRequired: advancedFeaturesCheck.upgradeRequired,
        }, { status: 403 });
      }
    }

    // Check if user can use take profits based on their plan
    if (normalizedTakeProfits.length > 0) {
      const takeProfitCheck = await canUseTakeProfits(normalizedTakeProfits.length);
      if (!takeProfitCheck.canUse) {
        return Response.json({
          error: takeProfitCheck.reason || 'Take profit targets not available',
          upgradeRequired: takeProfitCheck.upgradeRequired,
        }, { status: 403 });
      }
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
        symbol: normalizedSymbol,
        type: normalizedType as 'BUY' | 'SELL',
        quantity: normalizedQuantity,
        entryPrice: normalizedEntryPrice,
        executionTime,
        stopLoss: normalizedStopLoss,
        takeProfits: normalizedTakeProfits,
        manualCloses: normalizedManualCloses,
        totalFees: normalizedFee,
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
        totalFees: normalizedFee,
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

      if (sanitizedPsychology) {
        const psychologyData = {
          tradeId: tradeRecord.id,
          emotionBefore: sanitizedPsychology.emotionBefore,
          emotionAfter: sanitizedPsychology.emotionAfter,
          confidenceLevel: sanitizedPsychology.confidenceLevel ?? null,
          wasPlanned: sanitizedPsychology.wasPlanned ?? true,
          followedRules: sanitizedPsychology.followedRules ?? true,
          marketCondition: sanitizedPsychology.marketCondition,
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
      if (sanitizedJournal && (sanitizedJournal.journalEntry || sanitizedJournal.quickNotes || sanitizedJournal.lessonsLearned || sanitizedJournal.whatWentWell || sanitizedJournal.whatToImprove)) {
        const journalData = {
          tradeId: tradeRecord.id,
          journalEntry: sanitizedJournal.journalEntry,
          quickNotes: sanitizedJournal.quickNotes,
          lessonsLearned: sanitizedJournal.lessonsLearned,
          whatWentWell: sanitizedJournal.whatWentWell,
          whatToImprove: sanitizedJournal.whatToImprove,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        await tx.insert(tradeJournal).values(journalData);
      }

      const delta = Number((computation.realizedPnlNumber - parseFloat(normalizedFee)).toFixed(2));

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