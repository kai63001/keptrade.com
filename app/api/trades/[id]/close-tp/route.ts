import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, takeProfitLevels, tradeEntries } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { incrementPortfolioBalance, BalanceExecutor } from '@/lib/portfolio-balance';
import { PnLCalculator } from '@/lib/utils/pnl-calculator';


/**
 * Handle a take-profit close request for a trade identified by the route `id` parameter.
 *
 * Validates authentication and request body, computes realized P&L for the provided take-profit levels,
 * records exit entries and take-profit records, updates the trade and portfolio balance, and returns a
 * summary of the executed take-profit (partial or full close).
 *
 * @param request - NextRequest whose JSON body must include `takeProfitLevels` (array of objects with `price` and `quantity`) and `executionTime`.
 * @param context - An object with `params` that resolves to `{ id: string }`, the trade id to close at take profit.
 * @returns On success, a JSON object with:
 *   - `success`: true
 *   - `message`: human-readable summary (full or partial close)
 *   - `pnl`: realized P&L for the submitted take-profit levels (stringified number)
 *   - `exitPrice`: weighted average exit price used for the submitted levels
 *   - `quantityClosed`: total quantity closed by the submitted levels
 *   - `remainingQuantity`: remaining trade quantity after execution (0 if fully closed)
 *   - `executionTime`: ISO timestamp of the execution
 *   - `isFullClose`: boolean indicating whether the trade was fully closed
 *
 * Error responses return a JSON object with an `error` message and appropriate HTTP status codes (400, 401, 403, 404, 500).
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
        manualCloses: true,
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

    // Recalculate total P&L from ALL closing events (same as add trade modal logic)
    const entryPrice = parseFloat(trade.averageEntryPrice?.toString() || '0');
    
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
    
    // Add these new take profit levels
    for (const tpLevel of tpLevelsData) {
      const tpQuantity = parseFloat(tpLevel.quantity);
      const tpPrice = parseFloat(tpLevel.price);
      totalClosedQuantity += tpQuantity;
      totalClosedValue += tpQuantity * tpPrice;
    }
    
    // Calculate total realized P&L from all closing events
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
    
    // Calculate P&L for just these take profit levels (for trade entries)
    let tpPnl: number;
    try {
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: trade.symbol,
        tradeType: trade.type,
        lotSize: totalQuantityClosed,
        entryPrice: entryPrice,
        exitPrice: averageExitPrice,
        fees: 0 // Take profits don't have additional fees
      });
      tpPnl = pnlResult.pnl;
    } catch (error) {
      console.warn(`PnL calculation failed for ${trade.symbol} TP, using simple calculation:`, error);
      const pnlMultiplier = trade.type === 'BUY' ? 1 : -1;
      tpPnl = (averageExitPrice - entryPrice) * totalQuantityClosed * pnlMultiplier;
    }

    // Check if this closes the entire trade or partial
    const remainingQuantity = currentQuantity - totalQuantityClosed;
    const isFullClose = remainingQuantity <= 0.01; // Close enough to 0

    // Start transaction
    await db.transaction(async (tx) => {
      // Create trade entries for each take profit level (same as add trade modal)
      for (let i = 0; i < tpLevelsData.length; i++) {
        const tpLevel = tpLevelsData[i];
        const tpQuantity = parseFloat(tpLevel.quantity);
        const tpPrice = parseFloat(tpLevel.price);
        
        // Calculate P&L for this specific TP level (same as add trade modal)
        let tpPnl: number;
        try {
          const tpPnlResult = PnLCalculator.calculatePnL({
            symbol: trade.symbol,
            tradeType: trade.type,
            lotSize: tpQuantity,
            entryPrice: entryPrice,
            exitPrice: tpPrice,
            fees: 0 // Take profits don't have additional fees
          });
          tpPnl = tpPnlResult.pnl;
        } catch (error) {
          console.warn(`PnL calculation failed for ${trade.symbol} TP level, using simple calculation:`, error);
          const pnlMultiplier = trade.type === 'BUY' ? 1 : -1;
          tpPnl = (tpPrice - entryPrice) * tpQuantity * pnlMultiplier;
        }
        
        // Create trade entry for this TP level (same as add trade modal)
        await tx.insert(tradeEntries).values({
          tradeId,
          type: 'EXIT',
          quantity: tpQuantity.toString(),
          price: tpPrice.toString(),
          fees: '0',
          pnl: tpPnl.toFixed(2),
          executionTime: new Date(executionTime),
          notes: 'Take profit hit',
          createdAt: new Date(),
        });
      }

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
        realizedPnl: totalRealizedPnlGross.toFixed(2),
        averageExitPrice: isFullClose ? averageExitPrice.toString() : trade.averageExitPrice,
        closeTime: isFullClose ? new Date(executionTime) : trade.closeTime,
        updatedAt: new Date(),
      };

      await tx.update(trades)
        .set(updateData)
        .where(eq(trades.id, tradeId));

      const currentRealizedPnl = parseFloat(trade.realizedPnl?.toString() || '0');
      const previousTotalFees = parseFloat(trade.totalFees?.toString() || '0');
      const newTotalFees = previousTotalFees; // Take profit execution doesn't add fees
      const balanceDelta = Number(((totalRealizedPnlGross - currentRealizedPnl) - (newTotalFees - previousTotalFees)).toFixed(2));
      if (balanceDelta !== 0) {
        await incrementPortfolioBalance(tx as BalanceExecutor, trade.portfolio.id, balanceDelta);
      }
    });

    return NextResponse.json({
      success: true,
      message: isFullClose ? 'Trade fully closed at Take Profit' : 'Partial take profit executed',
      pnl: tpPnl.toFixed(2),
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