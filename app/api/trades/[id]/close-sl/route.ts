import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { PnLCalculator } from '@/lib/utils/pnl-calculator';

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

    // Calculate P&L for stop loss using proper PnL calculator
    const entryPrice = parseFloat(trade.averageEntryPrice?.toString() || '0');
    const slPrice = parseFloat(stopLossPrice);
    const currentQuantity = parseFloat(trade.currentQuantity.toString());
    
    let pnl: number;
    try {
      // Use PnL calculator for accurate forex calculations
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: trade.symbol,
        tradeType: trade.type,
        lotSize: currentQuantity,  // Use current quantity (remaining after partial close)
        entryPrice: entryPrice,
        exitPrice: slPrice,
        fees: 0
      });
      pnl = pnlResult.pnl;
    } catch (error) {
      // Fallback to simple calculation if symbol not found in PnL calculator
      console.warn(`PnL calculation failed for ${trade.symbol}, using simple calculation:`, error);
      pnl = trade.type === 'BUY' 
        ? (slPrice - entryPrice) * currentQuantity  // For BUY: negative when SL hits
        : (entryPrice - slPrice) * currentQuantity; // For SELL: negative when SL hits
    }

    const currentRealizedPnl = parseFloat(trade.realizedPnl?.toString() || '0');
    const newRealizedPnl = currentRealizedPnl + pnl;

    // Update trade - mark as CANCELLED (SL hit), set close price and time
    const updateData = {
      status: 'CANCELLED' as const,
      currentQuantity: '0',
      realizedPnl: newRealizedPnl.toFixed(2),
      averageExitPrice: slPrice.toString(),
      closeTime: new Date(executionTime),
      updatedAt: new Date(),
    };

    await db.update(trades)
      .set(updateData)
      .where(eq(trades.id, tradeId));

    const balanceDelta = Number((newRealizedPnl - currentRealizedPnl).toFixed(2));
    if (balanceDelta !== 0) {
      await incrementPortfolioBalance(db, trade.portfolio.id, balanceDelta);
    }

    return NextResponse.json({
      success: true,
      message: 'Trade closed at Stop Loss',
      pnl: pnl.toFixed(2),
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
