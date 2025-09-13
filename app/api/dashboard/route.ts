import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios } from '@/lib/db/schema';
import { eq, and, desc, sql, gte } from 'drizzle-orm';
import { subDays, startOfDay } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const portfolioId = searchParams.get('portfolioId');

    // Build the base condition
    const baseCondition = eq(portfolios.userId, userId);
    const whereCondition = portfolioId
      ? and(baseCondition, eq(trades.portfolioId, portfolioId))
      : baseCondition;

    // Get all trades for the user
    const allTrades = await db
      .select({
        trade: trades,
        portfolio: portfolios,
      })
      .from(trades)
      .innerJoin(portfolios, eq(trades.portfolioId, portfolios.id))
      .where(whereCondition)
      .orderBy(desc(trades.openTime));

    // Calculate total P&L
    const totalPnL = allTrades.reduce((sum, { trade }) => {
      const realizedPnL = parseFloat(trade.realizedPnl || '0');
      const unrealizedPnL = parseFloat(trade.unrealizedPnl || '0');
      const fees = parseFloat(trade.totalFees || '0');
      return sum + realizedPnL + unrealizedPnL - fees;
    }, 0);

    // Calculate win rate
    const completedTrades = allTrades.filter(({ trade }) => trade.status === 'COMPLETED');
    const winningTrades = completedTrades.filter(({ trade }) => {
      const pnl = parseFloat(trade.realizedPnl || '0') - parseFloat(trade.totalFees || '0');
      return pnl > 0;
    });
    const winRate = completedTrades.length > 0 ? (winningTrades.length / completedTrades.length) * 100 : 0;

    // Calculate average trade
    const averageTrade = completedTrades.length > 0 ?
      completedTrades.reduce((sum, { trade }) => {
        const pnl = parseFloat(trade.realizedPnl || '0') - parseFloat(trade.totalFees || '0');
        return sum + pnl;
      }, 0) / completedTrades.length : 0;

    // Get recent trades (last 10)
    const recentTrades = allTrades.slice(0, 10).map(({ trade, portfolio }) => ({
      id: trade.id,
      symbol: trade.symbol,
      type: trade.type,
      quantity: trade.initialQuantity,
      entryPrice: trade.averageEntryPrice,
      exitPrice: trade.averageExitPrice,
      realizedPnl: trade.realizedPnl,
      unrealizedPnl: trade.unrealizedPnl,
      status: trade.status,
      openTime: new Date(trade.openTime),
      closeTime: trade.closeTime ? new Date(trade.closeTime) : null,
      portfolioName: portfolio.name,
      fees: trade.totalFees,
    }));

    // Get this month's performance
    const thisMonthStart = startOfDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const thisMonthTrades = allTrades.filter(({ trade }) =>
      new Date(trade.openTime) >= thisMonthStart
    );

    const thisMonthPnL = thisMonthTrades.reduce((sum, { trade }) => {
      const realizedPnL = parseFloat(trade.realizedPnl || '0');
      const fees = parseFloat(trade.totalFees || '0');
      return sum + realizedPnL - fees;
    }, 0);

    // Get last month's performance for comparison
    const lastMonthStart = startOfDay(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1));
    const lastMonthEnd = startOfDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

    const lastMonthTrades = allTrades.filter(({ trade }) => {
      const openTime = new Date(trade.openTime);
      return openTime >= lastMonthStart && openTime < lastMonthEnd;
    });

    const lastMonthPnL = lastMonthTrades.length > 0 ? lastMonthTrades.reduce((sum, { trade }) => {
      const realizedPnL = parseFloat(trade.realizedPnl || '0');
      const fees = parseFloat(trade.totalFees || '0');
      return sum + realizedPnL - fees;
    }, 0) : 0;

    // Calculate percentage change
    const pnlChange = lastMonthPnL !== 0 ? ((thisMonthPnL - lastMonthPnL) / Math.abs(lastMonthPnL)) * 100 : 0;

    // Calculate win rate change
    const lastMonthCompleted = lastMonthTrades.filter(({ trade }) => trade.status === 'COMPLETED');
    const lastMonthWinning = lastMonthCompleted.filter(({ trade }) => {
      const pnl = parseFloat(trade.realizedPnl || '0') - parseFloat(trade.totalFees || '0');
      return pnl > 0;
    });
    const lastMonthWinRate = lastMonthCompleted.length > 0 ?
      (lastMonthWinning.length / lastMonthCompleted.length) * 100 : 0;

    const thisMonthCompleted = thisMonthTrades.filter(({ trade }) => trade.status === 'COMPLETED');
    const thisMonthWinning = thisMonthCompleted.filter(({ trade }) => {
      const pnl = parseFloat(trade.realizedPnl || '0') - parseFloat(trade.totalFees || '0');
      return pnl > 0;
    });
    const thisMonthWinRate = thisMonthCompleted.length > 0 ?
      (thisMonthWinning.length / thisMonthCompleted.length) * 100 : 0;

    const winRateChange = thisMonthWinRate - lastMonthWinRate;

    // Calculate trades count change
    const tradesChange = thisMonthTrades.length - lastMonthTrades.length;

    // Calculate average trade change
    const thisMonthAverage = thisMonthCompleted.length > 0 ? thisMonthPnL / thisMonthCompleted.length : 0;
    const lastMonthAverage = lastMonthCompleted.length > 0 ? lastMonthPnL / lastMonthCompleted.length : 0;
    const avgTradeChange = thisMonthAverage - lastMonthAverage;

    // Get trading activity for the last 30 days
    const thirtyDaysAgo = subDays(new Date(), 30);
    const recentActivity = await db
      .select({
        date: sql<Date>`DATE(${trades.openTime})`.as('date'),
        trades: sql<number>`COUNT(*)`.as('trades'),
        pnl: sql<number>`SUM(COALESCE(${trades.realizedPnl}, 0) - COALESCE(${trades.totalFees}, 0))`.as('pnl')
      })
      .from(trades)
      .innerJoin(portfolios, eq(trades.portfolioId, portfolios.id))
      .where(
        portfolioId
          ? and(eq(portfolios.userId, userId), gte(trades.openTime, thirtyDaysAgo), eq(trades.portfolioId, portfolioId))
          : and(eq(portfolios.userId, userId), gte(trades.openTime, thirtyDaysAgo))
      )
      .groupBy(sql`DATE(${trades.openTime})`)
      .orderBy(sql`DATE(${trades.openTime}) DESC`);

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalPL: {
            value: totalPnL,
            change: pnlChange,
            trend: pnlChange > 0 ? 'up' : pnlChange < 0 ? 'down' : 'neutral'
          },
          winRate: {
            value: winRate,
            change: winRateChange,
            trend: winRateChange > 0 ? 'up' : winRateChange < 0 ? 'down' : 'neutral'
          },
          totalTrades: {
            value: allTrades.length,
            change: tradesChange,
            trend: tradesChange > 0 ? 'up' : tradesChange < 0 ? 'down' : 'neutral'
          },
          averageTrade: {
            value: averageTrade,
            change: avgTradeChange,
            trend: avgTradeChange > 0 ? 'up' : avgTradeChange < 0 ? 'down' : 'neutral'
          }
        },
        recentTrades: recentTrades.slice(0, 5), // Top 5 most recent
        recentActivity,
        summary: {
          totalTrades: allTrades.length,
          completedTrades: completedTrades.length,
          pendingTrades: allTrades.filter(({ trade }) => trade.status === 'PENDING').length,
          thisMonthTrades: thisMonthTrades.length,
          thisMonthPnL,
          lastMonthPnL
        }
      }
    });

  } catch (error) {
    console.error('Dashboard API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}

// Add a POST endpoint for real-time updates
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, tradeId } = body;

    // This can be used to trigger real-time updates
    // For now, just return success to indicate the update was received
    console.log(`Dashboard update triggered: ${action} for trade ${tradeId}`);

    return NextResponse.json({ success: true, message: 'Update received' });
  } catch (error) {
    console.error('Dashboard update error:', error);
    return NextResponse.json(
      { error: 'Failed to process update' },
      { status: 500 }
    );
  }
}