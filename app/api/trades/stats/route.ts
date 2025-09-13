import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const portfolioId = searchParams.get('portfolioId');

    if (!portfolioId) {
      return NextResponse.json({ error: 'Portfolio ID is required' }, { status: 400 });
    }

    // Verify portfolio ownership
    const portfolios = await db.query.portfolios.findMany({
      where: (portfolio, { eq }) => eq(portfolio.userId, userId),
      columns: { id: true },
    });

    const userPortfolioIds = portfolios.map(p => p.id);
    if (!userPortfolioIds.includes(portfolioId)) {
      return NextResponse.json({ error: 'Unauthorized access to this portfolio' }, { status: 403 });
    }

    // Get trade statistics
    const [stats] = await db
      .select({
        totalTrades: sql<number>`COUNT(*)::integer`,
        activeTrades: sql<number>`COUNT(CASE WHEN ${trades.status} = 'PENDING' THEN 1 END)::integer`,
        completedTrades: sql<number>`COUNT(CASE WHEN ${trades.status} = 'COMPLETED' THEN 1 END)::integer`,
        cancelledTrades: sql<number>`COUNT(CASE WHEN ${trades.status} = 'CANCELLED' THEN 1 END)::integer`,
        totalRealizedPnl: sql<number>`COALESCE(SUM(CASE WHEN ${trades.realizedPnl} IS NOT NULL THEN ${trades.realizedPnl}::numeric ELSE 0 END), 0)::numeric`,
        totalUnrealizedPnl: sql<number>`COALESCE(SUM(CASE WHEN ${trades.unrealizedPnl} IS NOT NULL THEN ${trades.unrealizedPnl}::numeric ELSE 0 END), 0)::numeric`,
        totalFees: sql<number>`COALESCE(SUM(CASE WHEN ${trades.totalFees} IS NOT NULL THEN ${trades.totalFees}::numeric ELSE 0 END), 0)::numeric`,
        winningTrades: sql<number>`COUNT(CASE WHEN ${trades.realizedPnl}::numeric > 0 THEN 1 END)::integer`,
        losingTrades: sql<number>`COUNT(CASE WHEN ${trades.realizedPnl}::numeric < 0 THEN 1 END)::integer`,
      })
      .from(trades)
      .where(eq(trades.portfolioId, portfolioId));

    if (!stats) {
      return NextResponse.json({
        success: true,
        stats: {
          totalTrades: 0,
          activeTrades: 0,
          completedTrades: 0,
          cancelledTrades: 0,
          totalPnl: 0,
          winRate: 0,
          totalFees: 0,
        },
      });
    }

    // Calculate derived metrics
    const totalPnl = parseFloat(stats.totalRealizedPnl.toString()) + 
                    parseFloat(stats.totalUnrealizedPnl.toString()) - 
                    parseFloat(stats.totalFees.toString());

    const completedTradesCount = stats.winningTrades + stats.losingTrades;
    const winRate = completedTradesCount > 0 
      ? Math.round((stats.winningTrades / completedTradesCount) * 100) 
      : 0;

    const response = {
      success: true,
      stats: {
        totalTrades: stats.totalTrades,
        activeTrades: stats.activeTrades,
        completedTrades: stats.completedTrades,
        cancelledTrades: stats.cancelledTrades,
        totalPnl: parseFloat(totalPnl.toFixed(2)),
        winRate,
        totalFees: parseFloat(stats.totalFees.toString()),
        winningTrades: stats.winningTrades,
        losingTrades: stats.losingTrades,
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Error fetching trade statistics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}