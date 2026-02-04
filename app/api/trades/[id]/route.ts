import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, userPreferences, files as filesTable, tradePsychology, tradeEntries, takeProfitLevels, manualCloses as manualClosesTable, tradeJournal } from '@/lib/db/schema';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { eq, inArray, and } from 'drizzle-orm';
import { uploadTradeScreenshots, deleteTradeFiles } from '@/lib/storage/trade-files';
import { normalizeBreakevenSettings, isBreakevenTrade } from '@/lib/utils/breakeven';
import { prepareTradeComputation, TradeValidationError, type StopLossInput, type TakeProfitInput, type ManualCloseInput, type TradeComputationResult } from '@/lib/trades/calculations';
import { canUsePsychologyTracking, canUseAdvancedTradeFeatures, canUseTakeProfits } from '@/lib/utils/trade-validation';
import { validateImageFiles } from '@/lib/utils/image-validation';
import { JOURNAL_FIELD_LIMITS } from '@/lib/constants/journal';
import { checkRateLimit } from '@/lib/utils/rate-limit';

interface StopLossRequest {
  price?: string | null;
  isHit?: boolean | string | null;
  hitTime?: string | null;
}

interface TakeProfitRequest {
  price: string;
  quantity: string;
  isHit?: boolean | string | null;
  hitTime?: string | null;
  actualPrice?: string | null;
}

interface ManualCloseRequest {
  price: string;
  quantity: string;
  fees?: string | null;
  executionTime?: string | null;
  reason?: string | null;
}

interface PsychologyUpdatePayload {
  emotionBefore?: string | null;
  emotionAfter?: string | null;
  confidenceLevel?: string | number | null;
  wasPlanned?: boolean | string | null;
  followedRules?: boolean | string | null;
  marketCondition?: string | null;
}

interface JournalUpdatePayload {
  journalEntry?: string | null;
  quickNotes?: string | null;
  lessonsLearned?: string | null;
  whatWentWell?: string | null;
  whatToImprove?: string | null;
}

interface TradeUpdatePayload {
  symbol?: string;
  type?: 'BUY' | 'SELL' | string;
  quantity?: string;
  entryPrice?: string;
  fee?: string;
  executionTime?: string;
  stopLoss?: StopLossRequest | string | null;
  takeProfits?: TakeProfitRequest[];
  manualCloses?: ManualCloseRequest[];
  removeFileIds?: unknown;
  psychology?: PsychologyUpdatePayload | null;
  journal?: JournalUpdatePayload | null;
}

/**
 * Fetches a trade by ID, returns the trade with related records and computed metadata.
 *
 * Retrieves the trade owned by the authenticated user, computes `netPnl` and a `derivedStatus`
 * (one of `PENDING`, `TP`, `SL`, `MANUAL`, `BREAKEVEN`, `MULTIPLE`), and returns the trade with
 * its related data (portfolio, entries, takeProfitLevels, manualCloses, psychology, journal, files,
 * and playbooks).
 *
 * @param request - The incoming HTTP request
 * @param params - An object providing a promise that resolves to `{ id: string }` identifying the trade
 * @returns A JSON response containing either:
 *  - `{ success: true, trade: <trade object augmented with derivedStatus and netPnl> }` on success, or
 *  - an error object with an appropriate HTTP status for authentication, authorization, rate limiting,
 *    not-found, or server errors (401, 403, 404, 429, 500).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const RATE_LIMIT_WINDOW = 60_000;
    const RATE_LIMIT_MAX = 20;
    if (!checkRateLimit(clerkUser.id, 'trade:delete', RATE_LIMIT_MAX, RATE_LIMIT_WINDOW)) {
      return Response.json({
        error: 'Too many delete operations. Please try again shortly.',
      }, { status: 429 });
    }

    // Get trade with portfolio ownership verification
    const trade = await db.query.trades.findFirst({
      where: eq(trades.id, id),
      with: {
        portfolio: true,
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

    if (!trade) {
      return Response.json({ error: 'Trade not found' }, { status: 404 });
    }

    // Verify user owns the portfolio
    if (trade.portfolio.userId !== clerkUser.id) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    const preferences = await db.query.userPreferences.findFirst({
      where: eq(userPreferences.userId, clerkUser.id),
      columns: {
        breakevenType: true,
        breakevenFrom: true,
        breakevenTo: true,
      }
    });

    const breakevenSettings = normalizeBreakevenSettings(preferences);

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

    return Response.json({
      success: true,
      trade: {
        ...trade,
        derivedStatus,
        netPnl,
      }
    });

  } catch (error) {
    console.error('Error fetching trade:', error);
    return Response.json({ 
      error: 'Failed to fetch trade' 
    }, { status: 500 });
  }
}

/**
 * Handle HTTP PUT to update an existing trade by ID.
 *
 * Validates and sanitizes the incoming payload (JSON or multipart/form-data with optional screenshots), optionally runs trade computations when core trade fields change, persists updates to the trade and its related records (entries, take-profit levels, manual closes, psychology, journal, files), manages file removals and uploads, and adjusts the portfolio balance when needed.
 *
 * @param request - The incoming HTTP request containing the update payload or multipart form data with screenshots.
 * @param params - Route params promise resolving to an object with `id` (the trade ID to update).
 * @returns A Response containing `{ success: true, message, trade }` on success; on failure a JSON error object and an appropriate HTTP status.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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
        console.error('Invalid trade update payload:', error);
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
      symbol,
      type,
      quantity,
      entryPrice,
      fee,
      executionTime,
      stopLoss,
      takeProfits = [],
      manualCloses = [],
      removeFileIds = [],
      psychology,
      journal,
    } = (payload ?? {}) as TradeUpdatePayload;

    const validationErrors: string[] = [];

    const sanitizeString = (value: unknown, label: string, options?: { maxLength?: number }) => {
      if (value === undefined) return undefined;
      if (typeof value !== 'string') {
        validationErrors.push(`${label} must be a string.`);
        return undefined;
      }
      const trimmed = value.trim();
      if (!trimmed) {
        validationErrors.push(`${label} cannot be empty.`);
        return '';
      }
      if (options?.maxLength && trimmed.length > options.maxLength) {
        validationErrors.push(`${label} must be ${options.maxLength} characters or fewer.`);
        return trimmed.slice(0, options.maxLength);
      }
      return trimmed;
    };

    const sanitizeJournalField = (value: unknown, key: keyof typeof JOURNAL_FIELD_LIMITS) => {
      if (value === undefined) return undefined;
      if (typeof value !== 'string') {
        validationErrors.push(`Journal field "${key}" must be a string.`);
        return null;
      }
      const trimmed = value.trim();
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

    const normalizedSymbol = sanitizeString(symbol, 'Symbol', { maxLength: 32 });
    const normalizedType = type ? type.toUpperCase() : undefined;
    if (normalizedType && normalizedType !== 'BUY' && normalizedType !== 'SELL') {
      validationErrors.push('Trade type must be BUY or SELL.');
    }

    const quantityNumber = quantity !== undefined ? parseDecimal(quantity, 'Quantity', { min: 0, max: 1_000_000_000 }) : null;
    const entryPriceNumber = entryPrice !== undefined ? parseDecimal(entryPrice, 'Entry price', { min: 0, max: 1_000_000 }) : null;

    const normalizedQuantityStr = quantity !== undefined
      ? (quantityNumber !== null ? quantityNumber.toString() : undefined)
      : undefined;
    const normalizedEntryPriceStr = entryPrice !== undefined
      ? (entryPriceNumber !== null ? entryPriceNumber.toString() : undefined)
      : undefined;

    if (stopLoss !== undefined) {
      if (typeof stopLoss === 'string') {
        parseDecimal(stopLoss, 'Stop loss price', { min: 0, max: 1_000_000 });
      } else if (stopLoss && typeof stopLoss === 'object' && stopLoss.price) {
        parseDecimal(stopLoss.price, 'Stop loss price', { min: 0, max: 1_000_000 });
      }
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

    const sanitizedPsychology = psychology ? {
      emotionBefore: sanitizeString(psychology.emotionBefore, 'Emotion before trade', { maxLength: 60 }) ?? null,
      emotionAfter: sanitizeString(psychology.emotionAfter, 'Emotion after trade', { maxLength: 60 }) ?? null,
      confidenceLevel: psychology.confidenceLevel,
      wasPlanned: psychology.wasPlanned,
      followedRules: psychology.followedRules,
      marketCondition: sanitizeString(psychology.marketCondition, 'Market condition', { maxLength: 120 }) ?? null,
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

    // Check if user can use manual closes (advanced feature)
    if (manualCloses.length > 0) {
      const advancedFeaturesCheck = await canUseAdvancedTradeFeatures();
      if (!advancedFeaturesCheck.canUse) {
        return Response.json({
          error: advancedFeaturesCheck.reason || 'Manual close features not available',
          upgradeRequired: advancedFeaturesCheck.upgradeRequired,
        }, { status: 403 });
      }
    }

    // Check if user can use take profits based on their plan
    if (takeProfits.length > 0) {
      const takeProfitCheck = await canUseTakeProfits(takeProfits.length);
      if (!takeProfitCheck.canUse) {
        return Response.json({
          error: takeProfitCheck.reason || 'Take profit targets not available',
          upgradeRequired: takeProfitCheck.upgradeRequired,
        }, { status: 403 });
      }
    }

    const existingTrade = await db.query.trades.findFirst({
      where: eq(trades.id, id),
      with: {
        portfolio: true,
      },
    });

    if (!existingTrade) {
      return Response.json({ error: 'Trade not found' }, { status: 404 });
    }

    if (existingTrade.portfolio.userId !== clerkUser.id) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    let normalizedFee = existingTrade.totalFees || '0';
    if (fee !== undefined) {
      if (fee === '') {
        validationErrors.push('Fee cannot be empty.');
      } else {
        const feeNumber = parseDecimal(fee, 'Fees', { min: 0, max: 1_000_000, allowZero: true });
        if (feeNumber !== null) {
          normalizedFee = feeNumber.toFixed(2);
        }
      }
    }

    const stopLossObject: StopLossRequest | string | null | undefined = stopLoss;
    let normalizedStopLoss: StopLossInput | null = null;
    if (stopLossObject !== undefined && stopLossObject !== null) {
      if (typeof stopLossObject === 'string') {
        normalizedStopLoss = { price: stopLossObject };
      } else {
        const slIsHit = stopLossObject.isHit;
        const parsedIsHit = typeof slIsHit === 'string'
          ? ['true', '1', 'yes', 'y'].includes(slIsHit.trim().toLowerCase())
          : Boolean(slIsHit);
        normalizedStopLoss = {
          price: stopLossObject.price ?? null,
          isHit: parsedIsHit,
          hitTime: stopLossObject.hitTime ?? null,
        };
      }
    }

    const normalizedTakeProfits: TakeProfitInput[] = Array.isArray(takeProfits)
      ? takeProfits.map((tp) => ({
          price: tp.price,
          quantity: tp.quantity,
          isHit: typeof tp.isHit === 'string'
            ? ['true', '1', 'yes', 'y'].includes(tp.isHit.trim().toLowerCase())
            : tp.isHit,
          hitTime: tp.hitTime ?? null,
          actualPrice: tp.actualPrice ?? null,
        }))
      : [];

    const normalizedManualCloses: ManualCloseInput[] = Array.isArray(manualCloses)
      ? manualCloses.map((mc) => ({
          price: mc.price,
          quantity: mc.quantity,
          fees: mc.fees,
          executionTime: mc.executionTime,
          reason: mc.reason,
        }))
      : [];

    let computation: TradeComputationResult | null = null;

    // Only run computation if basic trade fields are being updated
    if (symbol !== undefined || type !== undefined || quantity !== undefined || entryPrice !== undefined || fee !== undefined || stopLoss !== undefined || takeProfits.length > 0 || manualCloses.length > 0) {
      try {
        computation = prepareTradeComputation({
          symbol: normalizedSymbol ?? existingTrade.symbol,
          type: (normalizedType ?? existingTrade.type).toUpperCase() as 'BUY' | 'SELL',
          quantity: normalizedQuantityStr ?? existingTrade.initialQuantity,
          entryPrice: normalizedEntryPriceStr ?? existingTrade.averageEntryPrice ?? '',
          executionTime: executionTime ?? existingTrade.openTime?.toISOString(),
          stopLoss: normalizedStopLoss,
          takeProfits: normalizedTakeProfits,
          manualCloses: normalizedManualCloses,
          totalFees: fee !== undefined ? normalizedFee : (existingTrade.totalFees ?? '0'),
        });
      } catch (error) {
        if (error instanceof TradeValidationError) {
          return Response.json({ error: error.message }, { status: 400 });
        }
        throw error;
      }
    }

    await db.transaction(async (tx) => {
      // Update basic trade fields only if they're provided
      if (computation) {
        await tx
          .update(trades)
          .set({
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
            totalFees: fee !== undefined ? normalizedFee : (existingTrade.totalFees ?? '0'),
            openTime: computation.tradeExecutionTime,
            closeTime: computation.tradeValues.closeTime,
            updatedAt: new Date(),
          })
          .where(eq(trades.id, id));

        await tx.delete(tradeEntries).where(eq(tradeEntries.tradeId, id));
        await tx.delete(takeProfitLevels).where(eq(takeProfitLevels.tradeId, id));
        await tx.delete(manualClosesTable).where(eq(manualClosesTable.tradeId, id));

        await tx.insert(tradeEntries).values({
          tradeId: id,
          ...computation.initialEntry,
        });

        if (computation.exitEntries.length > 0) {
          await tx.insert(tradeEntries).values(
            computation.exitEntries.map((entry) => ({
              tradeId: id,
              ...entry,
            })),
          );
        }

        if (computation.takeProfitLevels.length > 0) {
          await tx.insert(takeProfitLevels).values(
            computation.takeProfitLevels.map((level) => ({
              tradeId: id,
              ...level,
            })),
          );
        }

        if (computation.manualCloses.length > 0) {
          await tx.insert(manualClosesTable).values(
            computation.manualCloses.map((close) => ({
              tradeId: id,
              ...close,
            })),
          );
        }
      } else if (fee !== undefined) {
        // Only fee is being updated, update just the fee and timestamp
        await tx
          .update(trades)
          .set({
            totalFees: normalizedFee,
            updatedAt: new Date(),
          })
          .where(eq(trades.id, id));
      } else {
        // Just update the timestamp if only psychology/journal/files are being updated
        await tx
          .update(trades)
          .set({
            updatedAt: new Date(),
          })
          .where(eq(trades.id, id));
      }
    });

    if (psychology === null) {
      await db.delete(tradePsychology)
        .where(eq(tradePsychology.tradeId, existingTrade.id));
    } else if (sanitizedPsychology !== undefined) {
      const currentPsychology = await db.query.tradePsychology.findFirst({
        where: eq(tradePsychology.tradeId, existingTrade.id),
      });

      const clampBoolean = (value: unknown, fallback: boolean) => {
        if (typeof value === 'boolean') return value;
        if (typeof value === 'string') {
          const normalized = value.trim().toLowerCase();
          if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
          if (['false', '0', 'no', 'n'].includes(normalized)) return false;
        }
        return fallback;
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

      const normalizedPsychology = {
        emotionBefore: sanitizedPsychology?.emotionBefore ?? null,
        emotionAfter: sanitizedPsychology?.emotionAfter ?? null,
        confidenceLevel: clampConfidence(sanitizedPsychology?.confidenceLevel),
        wasPlanned: clampBoolean(sanitizedPsychology?.wasPlanned, currentPsychology?.wasPlanned ?? true),
        followedRules: clampBoolean(sanitizedPsychology?.followedRules, currentPsychology?.followedRules ?? true),
        marketCondition: sanitizedPsychology?.marketCondition ?? null,
      };

      if (currentPsychology) {
        await db.update(tradePsychology)
          .set(normalizedPsychology)
          .where(eq(tradePsychology.tradeId, existingTrade.id));
      } else {
        await db.insert(tradePsychology).values({
          tradeId: existingTrade.id,
          ...normalizedPsychology,
          createdAt: new Date(),
        });
      }
    }

    // Handle journal updates
    if (journal !== undefined) {
      if (journal === null) {
        await db.delete(tradeJournal)
          .where(eq(tradeJournal.tradeId, existingTrade.id));
      } else if (sanitizedJournal !== undefined) {
        const existingJournal = await db.query.tradeJournal.findFirst({
          where: eq(tradeJournal.tradeId, existingTrade.id)
        });

        if (existingJournal) {
          await db.update(tradeJournal)
            .set({
              journalEntry: sanitizedJournal.journalEntry,
              quickNotes: sanitizedJournal.quickNotes,
              lessonsLearned: sanitizedJournal.lessonsLearned,
              whatWentWell: sanitizedJournal.whatWentWell,
              whatToImprove: sanitizedJournal.whatToImprove,
              updatedAt: new Date()
            })
            .where(eq(tradeJournal.tradeId, existingTrade.id));
        } else {
          await db.insert(tradeJournal).values({
            tradeId: existingTrade.id,
            journalEntry: sanitizedJournal.journalEntry,
            quickNotes: sanitizedJournal.quickNotes,
            lessonsLearned: sanitizedJournal.lessonsLearned,
            whatWentWell: sanitizedJournal.whatWentWell,
            whatToImprove: sanitizedJournal.whatToImprove,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }
      }
    }

    const filesToRemove = Array.isArray(removeFileIds)
      ? removeFileIds.filter((value: unknown): value is string => typeof value === 'string' && value.trim().length > 0)
      : [];

    if (filesToRemove.length > 0) {
      const removable = await db.query.files.findMany({
        where: and(
          eq(filesTable.tradeId, existingTrade.id),
          inArray(filesTable.id, filesToRemove),
        ),
        columns: {
          id: true,
        },
      });

      const removableIds = removable.map((file) => file.id);
      if (removableIds.length > 0) {
        await deleteTradeFiles(removableIds);
      }
    }

    if (screenshotFiles.length > 0) {
      try {
        await uploadTradeScreenshots({
          userId: clerkUser.id,
          tradeId: existingTrade.id,
          files: screenshotFiles,
        });
      } catch (error) {
        console.error('Failed to upload trade screenshots during update:', error);
        return Response.json({
          error: error instanceof Error ? error.message : 'Failed to upload trade screenshots',
        }, { status: 500 });
      }
    }

    const refreshedTrade = await db.query.trades.findFirst({
      where: eq(trades.id, existingTrade.id),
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
        psychology: true,
        journal: true,
      },
    });

    // Only update portfolio balance if trade computation was run (basic fields changed)
    if (computation) {
      const previousRealized = Number.parseFloat(existingTrade.realizedPnl || '0');
      const previousFees = Number.parseFloat(existingTrade.totalFees || '0');
      const newFees = fee !== undefined ? Number.parseFloat(normalizedFee) : previousFees;
      const newRealized = Number(computation.realizedPnlNumber.toFixed(2));
      const balanceDelta = Number((newRealized - previousRealized - (newFees - previousFees)).toFixed(2));
      if (balanceDelta !== 0) {
        await incrementPortfolioBalance(db, existingTrade.portfolioId, balanceDelta);
      }
    }

    return Response.json({
      success: true,
      message: 'Trade updated successfully',
      trade: refreshedTrade,
    });

  } catch (error) {
    console.error('Error updating trade:', error);
    return Response.json({
      error: 'Failed to update trade'
    }, { status: 500 });
  }
}
// DELETE - Delete trade
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Get trade with portfolio ownership verification
    const existingTrade = await db.query.trades.findFirst({
      where: eq(trades.id, id),
      with: {
        portfolio: true
      }
    });

    if (!existingTrade) {
      return Response.json({ error: 'Trade not found' }, { status: 404 });
    }

    // Verify user owns the portfolio
    if (existingTrade.portfolio.userId !== clerkUser.id) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    const realizedPnl = Number.parseFloat(existingTrade.realizedPnl || '0');

    const tradeFiles = await db.query.files.findMany({
      where: eq(filesTable.tradeId, id),
      columns: {
        id: true,
      },
    });

    if (tradeFiles.length > 0) {
      await deleteTradeFiles(tradeFiles.map((file) => file.id));
    }

    // Delete the trade (cascade will handle related records)
    await db.delete(trades).where(eq(trades.id, id));

    if (Number.isFinite(realizedPnl) && realizedPnl !== 0) {
      await incrementPortfolioBalance(db, existingTrade.portfolioId, -Number(realizedPnl.toFixed(2)));
    }

    console.log('Trade deleted:', {
      userId: clerkUser.id,
      tradeId: id,
      symbol: existingTrade.symbol,
      realizedPnl,
    });

    return Response.json({
      success: true,
      message: 'Trade deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting trade:', error);
    return Response.json(
      { error: 'Failed to delete trade' },
      { status: 500 }
    );
  }
}

/**
 * Update psychology and/or journal data for a specific trade.
 *
 * Validates authentication, enforces a per-user rate limit, verifies trade ownership,
 * and (for psychology) enforces feature access. Normalizes input fields and upserts
 * the trade's psychology and/or journal records accordingly.
 *
 * @param request - The incoming HTTP Request containing a JSON body with optional `psychology` and `journal` payloads.
 * @param params - Route parameters; must include `id` (the trade ID to update).
 * @returns A JSON Response indicating success with a message, or an error object with an appropriate HTTP status code on failure.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const { psychology, journal } = body as { psychology?: PsychologyUpdatePayload, journal?: JournalUpdatePayload };

    if (!psychology && !journal) {
      return Response.json({ error: 'Psychology or journal data is required' }, { status: 400 });
    }

    const RATE_LIMIT_WINDOW = 30_000;
    const RATE_LIMIT_MAX = 40;
    if (!checkRateLimit(clerkUser.id, 'trade:patch', RATE_LIMIT_MAX, RATE_LIMIT_WINDOW)) {
      return Response.json({
        error: 'Too many updates. Please wait a moment and try again.',
      }, { status: 429 });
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

    // Verify trade ownership
    const trade = await db.query.trades.findFirst({
      where: eq(trades.id, id),
      with: {
        portfolio: true
      }
    });

    if (!trade) {
      return Response.json({ error: 'Trade not found' }, { status: 404 });
    }

    if (trade.portfolio.userId !== clerkUser.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Handle psychology updates
    if (psychology) {
      const normalizeString = (value?: string | null) => {
        if (typeof value !== 'string') return null;
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
      };

      const parseBoolean = (value: boolean | string | null | undefined, fallback: boolean) => {
        if (typeof value === 'boolean') return value;
        if (typeof value === 'string') {
          const normalized = value.trim().toLowerCase();
          if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
          if (['false', '0', 'no', 'n'].includes(normalized)) return false;
        }
        return fallback;
      };

      const parseConfidence = (value: string | number | null | undefined) => {
        if (typeof value === 'number') {
          return Number.isFinite(value) ? Math.min(Math.max(Math.round(value), 0), 10) : null;
        }
        if (typeof value === 'string') {
          const parsed = Number.parseInt(value, 10);
          if (Number.isFinite(parsed)) {
            return Math.min(Math.max(parsed, 0), 10);
          }
        }
        return null;
      };

      const currentPsychology = await db.query.tradePsychology.findFirst({
        where: eq(tradePsychology.tradeId, id),
      });

      const normalizedPsychology = {
        emotionBefore: normalizeString(psychology.emotionBefore ?? null),
        emotionAfter: normalizeString(psychology.emotionAfter ?? null),
        confidenceLevel: parseConfidence(psychology.confidenceLevel),
        wasPlanned: parseBoolean(psychology.wasPlanned, currentPsychology?.wasPlanned ?? true),
        followedRules: parseBoolean(psychology.followedRules, currentPsychology?.followedRules ?? true),
        marketCondition: normalizeString(psychology.marketCondition ?? null),
      };

      if (currentPsychology) {
        await db.update(tradePsychology)
          .set(normalizedPsychology)
          .where(eq(tradePsychology.tradeId, id));
      } else {
        await db.insert(tradePsychology).values({
          tradeId: id,
          ...normalizedPsychology,
          createdAt: new Date(),
        });
      }
    }

    // Handle journal updates
    if (journal) {
      const existingJournal = await db.query.tradeJournal.findFirst({
        where: eq(tradeJournal.tradeId, id)
      });

      if (existingJournal) {
        // Update existing journal
        await db.update(tradeJournal)
          .set({
            journalEntry: journal.journalEntry,
            quickNotes: journal.quickNotes,
            lessonsLearned: journal.lessonsLearned,
            whatWentWell: journal.whatWentWell,
            whatToImprove: journal.whatToImprove,
            updatedAt: new Date()
          })
          .where(eq(tradeJournal.tradeId, id));
      } else {
        // Create new journal entry
        await db.insert(tradeJournal).values({
          tradeId: id,
          journalEntry: journal.journalEntry,
          quickNotes: journal.quickNotes,
          lessonsLearned: journal.lessonsLearned,
          whatWentWell: journal.whatWentWell,
          whatToImprove: journal.whatToImprove,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    return Response.json({
      success: true,
      message: 'Trade updated successfully'
    });
  } catch (error) {
    console.error('Error updating trade:', error);
    return Response.json(
      { error: 'Failed to update trade' },
      { status: 500 }
    );
  }
}