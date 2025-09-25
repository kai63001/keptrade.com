import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, manualCloses as manualClosesTable } from '@/lib/db/schema';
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
    const { price, quantity, fees, executionTime, reason, notes } = body;

    // Validate required fields
    if (!price || !quantity) {
      return NextResponse.json({ 
        error: 'Price and quantity are required' 
      }, { status: 400 });
    }

    if (parseFloat(price) <= 0 || parseFloat(quantity) <= 0) {
      return NextResponse.json({ 
        error: 'Price and quantity must be greater than 0' 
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

    // Check if trade can be closed (must be PENDING)
    if (trade.status !== 'PENDING') {
      return NextResponse.json({ 
        error: 'Only pending trades can be manually closed' 
      }, { status: 400 });
    }

    // Check if close quantity doesn't exceed current quantity
    const closeQuantity = parseFloat(quantity);
    const currentQuantity = parseFloat(trade.currentQuantity.toString());
    
    if (closeQuantity > currentQuantity) {
      return NextResponse.json({ 
        error: `Close quantity (${closeQuantity}) cannot exceed current quantity (${currentQuantity})` 
      }, { status: 400 });
    }

    // Create manual close record
    const [manualClose] = await db.insert(manualClosesTable).values({
      tradeId: tradeId,
      price: parseFloat(price).toString(),
      quantity: parseFloat(quantity).toString(),
      fees: fees ? parseFloat(fees).toString() : '0',
      executionTime: new Date(executionTime),
      reason: reason || 'Manual close',
      notes: notes || null,
    }).returning();

    // Calculate P&L for this close using same logic as add trade modal
    const entryPrice = parseFloat(trade.averageEntryPrice?.toString() || '0');
    const closePrice = parseFloat(price);
    const closeFees = fees ? parseFloat(fees) : 0;
    
    let pnl: number;
    try {
      // Use PnL calculator for accurate forex calculations (same as add trade modal)
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: trade.symbol,
        tradeType: trade.type,
        lotSize: closeQuantity, // Use quantity directly (same as add trade modal)
        entryPrice: entryPrice,
        exitPrice: closePrice,
        fees: closeFees
      });
      pnl = pnlResult.pnl;
    } catch (error) {
      // Fallback to simple calculation if symbol not found in PnL calculator (same as add trade modal)
      console.warn(`PnL calculation failed for ${trade.symbol}, using simple calculation:`, error);
      const pnlMultiplier = trade.type === 'BUY' ? 1 : -1;
      pnl = (closePrice - entryPrice) * closeQuantity * pnlMultiplier - closeFees;
    }

    // Update manual close with calculated P&L
    await db.update(manualClosesTable)
      .set({ 
        pnl: pnl.toFixed(2)
      })
      .where(eq(manualClosesTable.id, manualClose.id));

    // Update trade quantities and status
    const newCurrentQuantity = currentQuantity - closeQuantity;
    const currentRealizedPnl = parseFloat(trade.realizedPnl?.toString() || '0');
    const newRealizedPnl = currentRealizedPnl + pnl;
    
    // Calculate average exit price for partial closes (same logic as add trade modal)
    let newAvgExitPrice = closePrice;
    if (trade.averageExitPrice) {
      const exitedQuantity = parseFloat(trade.initialQuantity) - newCurrentQuantity;
      const previousExitQuantity = exitedQuantity - closeQuantity;
      const previousExitValue = previousExitQuantity * parseFloat(trade.averageExitPrice);
      const totalExitValue = previousExitValue + (closeQuantity * closePrice);
      newAvgExitPrice = totalExitValue / exitedQuantity;
    }
    
    const updateData: {
      currentQuantity: string;
      realizedPnl: string;
      totalFees: string;
      updatedAt: Date;
      status?: 'COMPLETED' | 'PARTIAL';
      closeTime?: Date;
      averageExitPrice?: string;
    } = {
      currentQuantity: newCurrentQuantity.toString(),
      realizedPnl: newRealizedPnl.toFixed(2),
      totalFees: (parseFloat(trade.totalFees?.toString() || '0') + closeFees).toFixed(2),
      updatedAt: new Date(),
    };

    // If all quantity is closed, mark trade as completed
    if (newCurrentQuantity <= 0) {
      updateData.status = 'COMPLETED';
      updateData.closeTime = new Date(executionTime);
      updateData.averageExitPrice = newAvgExitPrice.toString();
    } else {
      // Partially closed via manual close
      updateData.status = 'PARTIAL';
      updateData.averageExitPrice = newAvgExitPrice.toString();
    }

    // Update the trade
    await db.update(trades)
      .set(updateData)
      .where(eq(trades.id, tradeId));

    const balanceDelta = Number((newRealizedPnl - currentRealizedPnl).toFixed(2));
    if (balanceDelta !== 0) {
      await incrementPortfolioBalance(db, trade.portfolio.id, balanceDelta);
    }

    return NextResponse.json({
      success: true,
      message: newCurrentQuantity <= 0 ? 'Trade closed completely' : 'Trade partially closed',
      manualClose: {
        ...manualClose,
        pnl: pnl.toFixed(2)
      },
      remainingQuantity: newCurrentQuantity,
    });

  } catch (error) {
    console.error('Error closing trade:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
