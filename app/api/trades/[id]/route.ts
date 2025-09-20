import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, userPreferences } from '@/lib/db/schema';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { eq } from 'drizzle-orm';
import { normalizeBreakevenSettings, isBreakevenTrade } from '@/lib/utils/breakeven';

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

    const body = await request.json();
    const {
      symbol,
      stopLoss,
      notes,
      status
    } = body;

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
    const [updatedTrade] = await db
      .update(trades)
      .set(updateData)
      .where(eq(trades.id, id))
      .returning();

    return Response.json({
      success: true,
      message: 'Trade updated successfully',
      trade: updatedTrade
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
