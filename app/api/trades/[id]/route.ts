import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, userPreferences, files as filesTable } from '@/lib/db/schema';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { eq, inArray, and } from 'drizzle-orm';
import { uploadTradeScreenshots, deleteTradeFiles } from '@/lib/storage/trade-files';
import { normalizeBreakevenSettings, isBreakevenTrade } from '@/lib/utils/breakeven';

interface TradeUpdatePayload {
  symbol?: string;
  stopLoss?: string | null;
  notes?: string | null;
  status?: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  removeFileIds?: unknown;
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
    } else {
      payload = await request.json();
    }

    const {
      symbol,
      stopLoss,
      notes,
      status,
      removeFileIds = [],
    } = (payload ?? {}) as TradeUpdatePayload;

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

    // Build update data
    const updateData: {
      symbol?: string;
      stopLoss?: string | null;
      notes?: string | null;
      status?: 'PENDING' | 'COMPLETED' | 'CANCELLED';
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (symbol !== undefined) updateData.symbol = symbol.toUpperCase().trim();
    if (stopLoss !== undefined) {
      if (stopLoss === null || stopLoss === '') {
        updateData.stopLoss = null;
      } else {
        const parsedStopLoss = parseFloat(stopLoss);
        if (isNaN(parsedStopLoss) || parsedStopLoss <= 0) {
          return Response.json({ error: 'Invalid stop loss' }, { status: 400 });
        }
        updateData.stopLoss = parsedStopLoss.toString();
      }
    }
    if (notes !== undefined) updateData.notes = notes?.trim() || null;
    if (status !== undefined) {
      if (!['PENDING', 'COMPLETED', 'CANCELLED'].includes(status)) {
        return Response.json({ error: 'Invalid status' }, { status: 400 });
      }
      updateData.status = status;
    }

    // Update trade
    await db
      .update(trades)
      .set(updateData)
      .where(eq(trades.id, id));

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
    return Response.json({ 
      error: 'Failed to delete trade' 
    }, { status: 500 });
  }
}
