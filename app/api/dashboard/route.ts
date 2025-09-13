import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios, takeProfitLevels, manualCloses } from '@/lib/db/schema';
import { eq, and, desc, sql, gte, sum } from 'drizzle-orm';
import { subDays, startOfDay } from 'date-fns';

// Function to calculate actual trade status based on quantities and exits
async function calculateTradeStatus(tradeId: string, initialQuantity: string, currentQuantity: string) {
  // Get take profit hits
  const tpHits = await db
    .select({
      totalTpQuantity: sum(takeProfitLevels.quantity).as('totalTpQuantity')
    })
    .from(takeProfitLevels)
    .where(and(
      eq(takeProfitLevels.tradeId, tradeId),
      eq(takeProfitLevels.isHit, true)
    ));

  // Get manual closes
  const manualCloseHits = await db
    .select({
      totalManualQuantity: sum(manualCloses.quantity).as('totalManualQuantity')
    })
    .from(manualCloses)
    .where(eq(manualCloses.tradeId, tradeId));

  const initialQty = parseFloat(initialQuantity);
  const currentQty = parseFloat(currentQuantity);
  const tpQty = parseFloat(tpHits[0]?.totalTpQuantity || '0');
  const manualQty = parseFloat(manualCloseHits[0]?.totalManualQuantity || '0');

  // Calculate total closed quantity
  const totalClosedQty = tpQty + manualQty;

  // Determine status
  if (currentQty === 0 || totalClosedQty >= initialQty) {
    return 'COMPLETED'; // Fully closed
  } else if (totalClosedQty > 0) {
    return 'PARTIAL'; // Partially closed
  } else {
    return 'PENDING'; // No exits yet
  }
}

export async function GET(request: NextRequest) {
  console.log('Dashboard API: GET request received');
  try {
    const { userId } = await auth();
    if (!userId) {
      console.log('Dashboard API: No userId found');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Dashboard API: Processing request for user:', userId);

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

    console.log('Dashboard API: Found', allTrades.length, 'trades for user');

    if (allTrades.length > 0) {
      console.log('Sample trade:', allTrades[0].trade);
      console.log('Portfolio ID filter:', portfolioId);
    }

    // Early return with basic data if no trades
    if (allTrades.length === 0) {
      console.log('Dashboard API: No trades found, returning empty stats');
      return NextResponse.json({
        success: true,
        data: {
          stats: {
            totalPL: { value: 0, change: 0, trend: 'neutral' },
            winRate: { value: 0, change: 0, trend: 'neutral' },
            totalTrades: { value: 0, change: 0, trend: 'neutral' },
            averageTrade: { value: 0, change: 0, trend: 'neutral' }
          },
          recentTrades: [],
          recentActivity: [],
          summary: {
            totalTrades: 0,
            completedTrades: 0,
            pendingTrades: 0,
            partialTrades: 0,
            thisMonthTrades: 0,
            thisMonthPnL: 0,
            lastMonthPnL: 0
          }
        }
      });
    }

    // Calculate total P&L
    const totalPnL = allTrades.reduce((sum, { trade }) => {
      const realizedPnL = parseFloat(trade.realizedPnl || '0');
      const unrealizedPnL = parseFloat(trade.unrealizedPnl || '0');
      const fees = parseFloat(trade.totalFees || '0');
      return sum + realizedPnL + unrealizedPnL - fees;
    }, 0);

    console.log('Dashboard API: Calculated total P&L:', totalPnL);

    // Simplified calculation using database status for now (avoiding complex async calculations)
    const completedTrades = allTrades.filter(({ trade }) => trade.status === 'COMPLETED');
    const winningTrades = completedTrades.filter(({ trade }) => {
      const pnl = parseFloat(trade.realizedPnl || '0') - parseFloat(trade.totalFees || '0');
      return pnl > 0;
    });
    const winRate = completedTrades.length > 0 ? (winningTrades.length / completedTrades.length) * 100 : 0;

    console.log('Dashboard API: Completed trades:', completedTrades.length);
    console.log('Dashboard API: Winning trades:', winningTrades.length);
    console.log('Dashboard API: Win rate:', winRate);

    // Calculate average trade
    const averageTrade = completedTrades.length > 0 ?
      completedTrades.reduce((sum, { trade }) => {
        const pnl = parseFloat(trade.realizedPnl || '0') - parseFloat(trade.totalFees || '0');
        return sum + pnl;
      }, 0) / completedTrades.length : 0;

    console.log('Dashboard API: Average trade:', averageTrade);

    // Get recent trades (last 10) with simplified status
    const recentTrades = allTrades.slice(0, 10).map(({ trade, portfolio }) => ({
      id: trade.id,
      symbol: trade.symbol,
      type: trade.type,
      quantity: trade.initialQuantity,
      entryPrice: trade.averageEntryPrice,
      exitPrice: trade.averageExitPrice,
      realizedPnl: trade.realizedPnl,
      unrealizedPnl: trade.unrealizedPnl,
      status: trade.status, // Use database status for now
      openTime: trade.openTime.toISOString(), // Convert to ISO string for JSON serialization
      closeTime: trade.closeTime ? trade.closeTime.toISOString() : null,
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

    // Simplified month comparison (using database status)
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
          partialTrades: 0, // Simplified for now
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