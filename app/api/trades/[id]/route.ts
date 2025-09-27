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

// GET - Get specific trade with all related data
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

// PUT - Update trade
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

    // Only require basic fields if they're provided (allow partial updates)
    if (symbol !== undefined && !symbol) {
      return Response.json({ error: 'Symbol cannot be empty' }, { status: 400 });
    }
    if (type !== undefined && !type) {
      return Response.json({ error: 'Type cannot be empty' }, { status: 400 });
    }
    if (quantity !== undefined && !quantity) {
      return Response.json({ error: 'Quantity cannot be empty' }, { status: 400 });
    }
    if (entryPrice !== undefined && !entryPrice) {
      return Response.json({ error: 'Entry price cannot be empty' }, { status: 400 });
    }

    // Validate fee if provided
    let normalizedFee = '0';
    if (fee !== undefined) {
      if (fee === '') {
        return Response.json({ error: 'Fee cannot be empty' }, { status: 400 });
      }
      const feeNumber = parseFloat(fee);
      if (isNaN(feeNumber) || feeNumber < 0) {
        return Response.json({
          error: 'Fee must be a valid positive number or zero',
        }, { status: 400 });
      }
      normalizedFee = feeNumber.toFixed(2);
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
    if (symbol || type || quantity || entryPrice || fee !== undefined || stopLoss !== undefined || takeProfits.length > 0 || manualCloses.length > 0) {
      try {
        computation = prepareTradeComputation({
          symbol: symbol || existingTrade.symbol,
          type: (type || existingTrade.type).toUpperCase() as 'BUY' | 'SELL',
          quantity: quantity || existingTrade.initialQuantity,
          entryPrice: entryPrice || existingTrade.averageEntryPrice || '',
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
    } else if (psychology !== undefined) {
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
        where: eq(tradePsychology.tradeId, existingTrade.id),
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
    if (journal) {
      const existingJournal = await db.query.tradeJournal.findFirst({
        where: eq(tradeJournal.tradeId, existingTrade.id)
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
          .where(eq(tradeJournal.tradeId, existingTrade.id));
      } else {
        // Create new journal entry
        await db.insert(tradeJournal).values({
          tradeId: existingTrade.id,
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

    const filesToRemove = Array.isArray(removeFileIds)
      ? removeFileIds.filter((value: unknown): value is string => typeof value === 'string')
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

// PATCH - Update psychology and journal data for a specific trade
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
