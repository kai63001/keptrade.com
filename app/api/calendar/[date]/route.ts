import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios } from '@/lib/db/schema';
import { eq, and, gte, lte, desc } from 'drizzle-orm';


export async function GET(
  request: NextRequest,
  context: { params: Promise<{ date: string }> }
) {
  const params = await context.params;
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const dateParam = params.date;
    if (!dateParam) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 });
    }

    // Parse date string as local date (YYYY-MM-DD format)
    const [year, month, day] = dateParam.split('-').map(Number);
    const targetDate = new Date(year, month - 1, day);
    
    // Create start and end dates in local timezone
    const start = new Date(year, month - 1, day, 0, 0, 0, 0);
    const end = new Date(year, month - 1, day, 23, 59, 59, 999);

    // Get all trades for the specific date
    const tradesData = await db
      .select({
        id: trades.id,
        symbol: trades.symbol,
        type: trades.type,
        status: trades.status,
        openTime: trades.openTime,
        closeTime: trades.closeTime,
        initialQuantity: trades.initialQuantity,
        currentQuantity: trades.currentQuantity,
        averageEntryPrice: trades.averageEntryPrice,
        averageExitPrice: trades.averageExitPrice,
        realizedPnl: trades.realizedPnl,
        unrealizedPnl: trades.unrealizedPnl,
        totalFees: trades.totalFees,
        portfolioId: trades.portfolioId,
      })
      .from(trades)
      .innerJoin(portfolios, eq(trades.portfolioId, portfolios.id))
      .where(
        and(
          eq(portfolios.userId, userId),
          gte(trades.openTime, start),
          lte(trades.openTime, end)
        )
      )
      .orderBy(desc(trades.openTime));

    // Calculate net P&L for each trade
    const tradesWithPnL = tradesData.map(trade => {
      let tradePnL = 0;

      // Add realized P&L
      if (trade.realizedPnl) {
        tradePnL += parseFloat(trade.realizedPnl);
      }

      // Add unrealized P&L if any
      if (trade.unrealizedPnl) {
        tradePnL += parseFloat(trade.unrealizedPnl);
      }

      // Subtract fees
      if (trade.totalFees) {
        tradePnL -= parseFloat(trade.totalFees);
      }

      return {
        ...trade,
        netPnL: Number(tradePnL.toFixed(2))
      };
    });

    // Calculate daily summary
    const totalTrades = tradesWithPnL.length;
    const totalPnL = tradesWithPnL.reduce((sum, trade) => sum + trade.netPnL, 0);
    const winningTrades = tradesWithPnL.filter(trade => trade.netPnL > 0).length;
    const losingTrades = tradesWithPnL.filter(trade => trade.netPnL < 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

    return NextResponse.json({
      success: true,
      data: {
        date: targetDate,
        trades: tradesWithPnL,
        summary: {
          totalTrades,
          totalPnL: Number(totalPnL.toFixed(2)),
          winningTrades,
          losingTrades,
          winRate: Number(winRate.toFixed(1)),
          avgPnL: totalTrades > 0 ? Number((totalPnL / totalTrades).toFixed(2)) : 0
        }
      }
    });

  } catch (error) {
    console.error('Calendar date API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trades for date' },
      { status: 500 }
    );
  }
}