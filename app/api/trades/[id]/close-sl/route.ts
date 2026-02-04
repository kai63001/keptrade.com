import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, manualCloses, takeProfitLevels, tradeEntries } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { PnLCalculator } from '@/lib/utils/pnl-calculator';


/**
 * Handle a POST request to close a trade at its stop loss, record the exit, and update related portfolio and trade state.
 *
 * Validates authentication and input, computes gross realized P&L including prior closes, creates an EXIT trade entry for the remaining quantity at the provided stop loss price, updates the trade to `CANCELLED` with final exit price/time and realized P&L, and adjusts the portfolio balance if necessary.
 *
 * @param request - Next.js request whose JSON body must include `stopLossPrice` and may include `executionTime`.
 * @param context - Route context with `params` that resolves to an object containing `id` (the trade ID).
 * @returns On success: JSON containing `success: true`, `message`, `pnl` (string), `exitPrice` (number), and `executionTime` (ISO string). On failure: JSON containing `error` and an appropriate HTTP status code (401, 403, 400, 404, or 500).
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const tradeId = params.id;

    if (!tradeId) {
      return NextResponse.json({ error: 'Trade ID is required' }, { status: 400 });
    }

    const body = await request.json();
    const { stopLossPrice, executionTime } = body;

    // Validate required fields
    if (!stopLossPrice) {
      return NextResponse.json({ 
        error: 'Stop loss price is required' 
      }, { status: 400 });
    }

    if (parseFloat(stopLossPrice) <= 0) {
      return NextResponse.json({ 
        error: 'Stop loss price must be greater than 0' 
      }, { status: 400 });
    }

    // Get the trade and verify ownership
    const trade = await db.query.trades.findFirst({
      where: eq(trades.id, tradeId),
      with: {
        portfolio: true,
        manualCloses: true,
        takeProfitLevels: true,
      }
    });

    if (!trade) {
      return NextResponse.json({ error: 'Trade not found' }, { status: 404 });
    }

    // Verify user owns the portfolio
    if (trade.portfolio.userId !== userId) {
      return NextResponse.json({ error: 'Unauthorized access to this trade' }, { status: 403 });
    }

    // Check if trade can be closed (must be PENDING or PARTIAL)
    if (trade.status !== 'PENDING' && trade.status !== 'PARTIAL') {
      return NextResponse.json({ 
        error: 'Only pending or partially closed trades can be closed at stop loss' 
      }, { status: 400 });
    }

    // Recalculate total P&L from ALL closing events (same as add trade modal logic)
    const entryPrice = parseFloat(trade.averageEntryPrice?.toString() || '0');
    const slPrice = parseFloat(stopLossPrice);
    const currentQuantity = parseFloat(trade.currentQuantity.toString());
    
    // Calculate total closed quantity and value from all existing closing events
    let totalClosedQuantity = 0;
    let totalClosedValue = 0;
    
    // Add existing manual closes
    if (trade.manualCloses && trade.manualCloses.length > 0) {
      for (const mc of trade.manualCloses) {
        const mcQuantity = parseFloat(mc.quantity);
        const mcPrice = parseFloat(mc.price);
        totalClosedQuantity += mcQuantity;
        totalClosedValue += mcQuantity * mcPrice;
      }
    }
    
    // Add existing hit take profits
    if (trade.takeProfitLevels && trade.takeProfitLevels.length > 0) {
      for (const tp of trade.takeProfitLevels) {
        if (tp.isHit) {
          const tpQuantity = parseFloat(tp.quantity);
          const tpPrice = parseFloat(tp.actualPrice || tp.price);
          totalClosedQuantity += tpQuantity;
          totalClosedValue += tpQuantity * tpPrice;
          // Take profits don't have additional fees
        }
      }
    }
    
    // Add this stop loss (closes remaining quantity)
    totalClosedQuantity += currentQuantity;
    totalClosedValue += currentQuantity * slPrice;
    // Stop loss doesn't have additional fees

    // Calculate total realized P&L (gross) from all closing events
    let totalRealizedPnlGross: number;
    try {
      // Use PnL calculator for accurate forex calculations
      const avgExitPrice = totalClosedValue / totalClosedQuantity;
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: trade.symbol,
        tradeType: trade.type,
        lotSize: totalClosedQuantity,
        entryPrice: entryPrice,
        exitPrice: avgExitPrice,
        fees: 0
      });
      totalRealizedPnlGross = pnlResult.pnl;
    } catch (error) {
      // Fallback to simple calculation if symbol not found in PnL calculator
      console.warn(`PnL calculation failed for ${trade.symbol}, using simple calculation:`, error);
      const avgExitPrice = totalClosedValue / totalClosedQuantity;
      const pnlMultiplier = trade.type === 'BUY' ? 1 : -1;
      totalRealizedPnlGross = (avgExitPrice - entryPrice) * totalClosedQuantity * pnlMultiplier;
    }
    
    // Calculate P&L for just this stop loss (for trade entry)
    let slPnl: number;
    try {
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: trade.symbol,
        tradeType: trade.type,
        lotSize: currentQuantity,
        entryPrice: entryPrice,
        exitPrice: slPrice,
        fees: 0 // Stop loss doesn't have additional fees
      });
      slPnl = pnlResult.pnl;
    } catch (error) {
      console.warn(`PnL calculation failed for ${trade.symbol} SL, using simple calculation:`, error);
      const pnlMultiplier = trade.type === 'BUY' ? 1 : -1;
      slPnl = (slPrice - entryPrice) * currentQuantity * pnlMultiplier;
    }

    // Create trade entry for stop loss (same as add trade modal)
    await db.insert(tradeEntries).values({
      tradeId,
      type: 'EXIT',
      quantity: currentQuantity.toString(),
      price: slPrice.toString(),
      fees: '0',
      pnl: slPnl.toFixed(2),
      executionTime: new Date(executionTime),
      notes: 'Stop loss hit',
      createdAt: new Date(),
    });

    // Update trade - mark as CANCELLED (SL hit), set close price and time
    const updateData = {
      status: 'CANCELLED' as const,
      currentQuantity: '0',
      realizedPnl: totalRealizedPnlGross.toFixed(2),
      averageExitPrice: slPrice.toString(),
      closeTime: new Date(executionTime),
      updatedAt: new Date(),
    };

    await db.update(trades)
      .set(updateData)
      .where(eq(trades.id, tradeId));

    const currentRealizedPnl = parseFloat(trade.realizedPnl?.toString() || '0');
    const previousTotalFees = parseFloat(trade.totalFees?.toString() || '0');
    const newTotalFees = previousTotalFees; // Stop loss event doesn't add fees
    const balanceDelta = Number(((totalRealizedPnlGross - currentRealizedPnl) - (newTotalFees - previousTotalFees)).toFixed(2));
    if (balanceDelta !== 0) {
      await incrementPortfolioBalance(db, trade.portfolio.id, balanceDelta);
    }

    return NextResponse.json({
      success: true,
      message: 'Trade closed at Stop Loss',
      pnl: slPnl.toFixed(2),
      exitPrice: slPrice,
      executionTime: new Date(executionTime).toISOString(),
    });

  } catch (error) {
    console.error('Error closing trade at SL:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}