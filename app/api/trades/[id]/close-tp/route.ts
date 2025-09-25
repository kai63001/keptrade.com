import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, takeProfitLevels } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { incrementPortfolioBalance, BalanceExecutor } from '@/lib/portfolio-balance';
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
    const { takeProfitLevels: tpLevelsData, executionTime } = body;

    // Validate TP levels
    if (!tpLevelsData || !Array.isArray(tpLevelsData) || tpLevelsData.length === 0) {
      return NextResponse.json({ 
        error: 'At least one take profit level is required' 
      }, { status: 400 });
    }

    // Validate each TP level (now using absolute quantities like add trade modal)
    for (const tp of tpLevelsData) {
      if (!tp.price || !tp.quantity) {
        return NextResponse.json({ 
          error: 'Each take profit level must have price and quantity' 
        }, { status: 400 });
      }
      if (parseFloat(tp.price) <= 0 || parseFloat(tp.quantity) <= 0) {
        return NextResponse.json({ 
          error: 'Invalid take profit price or quantity values' 
        }, { status: 400 });
      }
    }

    // Get the trade and verify ownership
    const trade = await db.query.trades.findFirst({
      where: eq(trades.id, tradeId),
      with: {
        portfolio: true,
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

    // Check if trade can be closed (must be PENDING)
    if (trade.status !== 'PENDING') {
      return NextResponse.json({ 
        error: 'Only pending trades can be closed at take profit' 
      }, { status: 400 });
    }

    // Calculate weighted average exit price and total quantity (same as add trade modal)
    const currentQuantity = parseFloat(trade.currentQuantity.toString());
    let totalQuantityClosed = 0;
    let totalValue = 0;

    for (const tpLevel of tpLevelsData) {
      const quantity = parseFloat(tpLevel.quantity);
      const price = parseFloat(tpLevel.price);
      
      totalQuantityClosed += quantity;
      totalValue += quantity * price;
    }

    const averageExitPrice = totalValue / totalQuantityClosed;

    // Calculate P&L using same logic as add trade modal
    const entryPrice = parseFloat(trade.averageEntryPrice?.toString() || '0');
    
    let pnl: number;
    try {
      // Use PnL calculator for accurate forex calculations (same as add trade modal)
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: trade.symbol,
        tradeType: trade.type,
        lotSize: totalQuantityClosed, // Use quantity directly (same as add trade modal)
        entryPrice: entryPrice,
        exitPrice: averageExitPrice,
        fees: 0 // Take profits typically don't have additional fees
      });
      pnl = pnlResult.pnl;
    } catch (error) {
      // Fallback to simple calculation if symbol not found in PnL calculator (same as add trade modal)
      console.warn(`PnL calculation failed for ${trade.symbol}, using simple calculation:`, error);
      const pnlMultiplier = trade.type === 'BUY' ? 1 : -1;
      pnl = (averageExitPrice - entryPrice) * totalQuantityClosed * pnlMultiplier;
    }

    const currentRealizedPnl = parseFloat(trade.realizedPnl?.toString() || '0');
    const newRealizedPnl = currentRealizedPnl + pnl;

    // Check if this closes the entire trade or partial
    const remainingQuantity = currentQuantity - totalQuantityClosed;
    const isFullClose = remainingQuantity <= 0.01; // Close enough to 0

    // Start transaction
    await db.transaction(async (tx) => {
      // Update or create take profit levels
      for (let i = 0; i < tpLevelsData.length; i++) {
        const tpLevel = tpLevelsData[i];
        const level = i + 1; // Generate level automatically (1, 2, 3, ...)
        
        const existingTp = trade.takeProfitLevels.find(tp => tp.level === level);
        
        if (existingTp) {
          // Update existing TP level
          await tx.update(takeProfitLevels)
            .set({
              price: tpLevel.price.toString(),
              quantity: tpLevel.quantity,
              isHit: true,
              hitTime: new Date(executionTime),
              actualPrice: tpLevel.price.toString(),
            })
            .where(eq(takeProfitLevels.id, existingTp.id));
        } else {
          // Create new TP level
          await tx.insert(takeProfitLevels).values({
            tradeId,
            level,
            price: tpLevel.price.toString(),
            quantity: tpLevel.quantity,
            isHit: true,
            hitTime: new Date(executionTime),
            actualPrice: tpLevel.price.toString(),
          });
        }
      }

      // Update trade
      const updateData = {
        status: isFullClose ? ('COMPLETED' as const) : ('PENDING' as const),
        currentQuantity: isFullClose ? '0' : remainingQuantity.toFixed(8),
        realizedPnl: newRealizedPnl.toFixed(2),
        averageExitPrice: isFullClose ? averageExitPrice.toString() : trade.averageExitPrice,
        closeTime: isFullClose ? new Date(executionTime) : trade.closeTime,
        updatedAt: new Date(),
      };

      await tx.update(trades)
        .set(updateData)
        .where(eq(trades.id, tradeId));

      const balanceDelta = Number((newRealizedPnl - currentRealizedPnl).toFixed(2));
      if (balanceDelta !== 0) {
        await incrementPortfolioBalance(tx as BalanceExecutor, trade.portfolio.id, balanceDelta);
      }
    });

    return NextResponse.json({
      success: true,
      message: isFullClose ? 'Trade fully closed at Take Profit' : 'Partial take profit executed',
      pnl: pnl.toFixed(2),
      exitPrice: averageExitPrice,
      quantityClosed: totalQuantityClosed,
      remainingQuantity: isFullClose ? 0 : remainingQuantity,
      executionTime: new Date(executionTime).toISOString(),
      isFullClose,
    });

  } catch (error) {
    console.error('Error closing trade at TP:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
