import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, tradeEntries, portfolios, takeProfitLevels, manualCloses } from '@/lib/db/schema';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { startOfDay, endOfDay, parseISO } from 'date-fns';

// Simplified calendar API - uses direct P&L from trade records

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const portfolioId = searchParams.get('portfolioId');

    if (!startDate || !endDate) {
      return NextResponse.json({ error: 'Start date and end date are required' }, { status: 400 });
    }

    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));

    // Build the query condition
    let whereCondition = and(
      eq(portfolios.userId, userId),
      gte(trades.openTime, start),
      lte(trades.openTime, end)
    );

    if (portfolioId) {
      whereCondition = and(whereCondition, eq(trades.portfolioId, portfolioId));
    }

    // Get all trades within the date range (no JOINs to avoid duplicates)
    const tradesData = await db
      .select({
        trade: trades,
      })
      .from(trades)
      .innerJoin(portfolios, eq(trades.portfolioId, portfolios.id))
      .where(whereCondition)
      .orderBy(desc(trades.openTime));

    // Group trades by date and calculate daily P&L
    const dailyData = new Map<string, {
      date: Date;
      profit: number;
      loss: number;
      netPnL: number;
      tradesCount: number;
      trades: (typeof trades.$inferSelect)[];
    }>();

    for (const row of tradesData as Array<{
      trade: typeof trades.$inferSelect;
    }>) {
      const trade = row.trade;
      const dateKey = startOfDay(trade.openTime).toISOString();

      if (!dailyData.has(dateKey)) {
        dailyData.set(dateKey, {
          date: startOfDay(trade.openTime),
          profit: 0,
          loss: 0,
          netPnL: 0,
          tradesCount: 0,
          trades: []
        });
      }

      const dayData = dailyData.get(dateKey)!;

      // Use the same simple P&L calculation as dashboard API
      let tradePnL = 0;

      // Add realized P&L directly from the trade (already calculated correctly in trade creation)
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

      // Update daily totals
      if (tradePnL > 0) {
        dayData.profit += tradePnL;
      } else if (tradePnL < 0) {
        dayData.loss += Math.abs(tradePnL);
      }

      dayData.netPnL += tradePnL;

      // Count unique trades
      if (!dayData.trades.find(t => t.id === trade.id)) {
        dayData.tradesCount += 1;
        dayData.trades.push(trade);
      }
    }

    // Convert map to array and format for frontend
    interface CalendarDataItem {
      date: Date;
      profit: number;
      loss: number;
      netPnL: number;
      tradesCount: number;
    }

    const calendarData: CalendarDataItem[] = Array.from(dailyData.values()).map(day => ({
      date: day.date,
      profit: Number(day.profit.toFixed(2)),
      loss: Number(day.loss.toFixed(2)),
      netPnL: Number(day.netPnL.toFixed(2)),
      tradesCount: day.tradesCount
    }));

    return NextResponse.json({
      success: true,
      data: calendarData,
      meta: {
        totalDays: calendarData.length,
        totalTrades: calendarData.reduce((sum, day) => sum + day.tradesCount, 0),
        totalPnL: calendarData.reduce((sum, day) => sum + day.netPnL, 0),
        winningDays: calendarData.filter(day => day.netPnL > 0).length,
        losingDays: calendarData.filter(day => day.netPnL < 0).length
      }
    });

  } catch (error) {
    console.error('Calendar API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch calendar data' },
      { status: 500 }
    );
  }
}