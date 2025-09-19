import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { 
  trades, 
  portfolios
} from '@/lib/db/schema';
import { eq, and, gte, sql, desc, count, sum, avg } from 'drizzle-orm';

// Cache configuration for performance
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const analyticsCache = new Map<string, { data: unknown; timestamp: number }>();

// Rate limiting for security
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 100; // requests per hour
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(userId, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW
    });
    return true;
  }

  if (userLimit.count >= RATE_LIMIT) {
    return false;
  }

  userLimit.count++;
  return true;
}

function getCachedData(cacheKey: string): unknown | null {
  const cached = analyticsCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  return null;
}

function setCachedData(cacheKey: string, data: unknown): void {
  analyticsCache.set(cacheKey, {
    data,
    timestamp: Date.now()
  });
}

// Secure data sanitization
function sanitizeTimeframe(timeframe: string): string {
  const allowed = ['7d', '30d', '90d', '1y', 'all'];
  return allowed.includes(timeframe) ? timeframe : '30d';
}

function getDateRange(timeframe: string): { startDate: Date | null; endDate: Date } {
  const endDate = new Date();
  let startDate: Date | null = null;

  switch (timeframe) {
    case '7d':
      startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90d':
      startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      break;
    case '1y':
      startDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
      break;
    case 'all':
      startDate = null;
      break;
  }

  return { startDate, endDate };
}

export async function GET(request: NextRequest) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting check
    if (!checkRateLimit(clerkUser.id)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const portfolioId = searchParams.get('portfolioId');
    const timeframe = sanitizeTimeframe(searchParams.get('timeframe') || '30d');

    if (!portfolioId) {
      return NextResponse.json(
        { error: 'Portfolio ID is required' },
        { status: 400 }
      );
    }

    // Check cache first
    const cacheKey = `${clerkUser.id}-${portfolioId}-${timeframe}`;
    const cachedResult = getCachedData(cacheKey);
    if (cachedResult) {
      return NextResponse.json(cachedResult);
    }

    // Verify portfolio ownership
    const portfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, portfolioId),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!portfolio) {
      return NextResponse.json({ error: 'Portfolio not found' }, { status: 404 });
    }

  const { startDate } = getDateRange(timeframe);

    // Build date filter condition
    const dateCondition = startDate
      ? and(eq(trades.portfolioId, portfolioId), gte(trades.createdAt, startDate))
      : eq(trades.portfolioId, portfolioId);

    // 1. Overview Statistics
    const overviewStats = await db
      .select({
        totalTrades: count(),
        totalVolume: sum(sql`CAST(${trades.initialQuantity} AS DECIMAL)`),
        totalRealizedPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalUnrealizedPnl: sum(sql`CAST(${trades.unrealizedPnl} AS DECIMAL)`),
        avgTradeSize: avg(sql`CAST(${trades.initialQuantity} AS DECIMAL)`),
      })
      .from(trades)
      .where(dateCondition)
      .then(rows => rows[0]);

    // 2. Status Distribution
    const statusDistribution = await db
      .select({
        status: trades.status,
        count: count(),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`)
      })
      .from(trades)
      .where(dateCondition)
      .groupBy(trades.status);

    // 3. Symbol Performance
    const symbolPerformance = await db
      .select({
        symbol: trades.symbol,
        totalTrades: count(),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(trades)
      .where(dateCondition)
      .groupBy(trades.symbol)
      .orderBy(desc(sql`sum(CAST(${trades.realizedPnl} AS DECIMAL))`))
      .limit(10);

    // 4. Daily Performance - Simplified approach
    const chartStartDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentTrades = await db
      .select()
      .from(trades)
      .where(and(
        eq(trades.portfolioId, portfolioId),
        gte(trades.openTime, chartStartDate)
      ))
      .orderBy(trades.openTime);

    // Process daily data in JavaScript for better reliability
    const dailyMap = new Map<string, { totalTrades: number; totalPnl: number; wins: number; losses: number }>();
    
    recentTrades.forEach(trade => {
      const date = trade.openTime.toISOString().split('T')[0];
      const pnl = Number(trade.realizedPnl) || 0;
      
      if (!dailyMap.has(date)) {
        dailyMap.set(date, { totalTrades: 0, totalPnl: 0, wins: 0, losses: 0 });
      }
      
      const day = dailyMap.get(date)!;
      day.totalTrades++;
      day.totalPnl += pnl;
      if (pnl > 0) day.wins++;
      else if (pnl < 0) day.losses++;
    });
    
    const dailyPerformance = Array.from(dailyMap.entries()).map(([date, data]) => ({
      date,
      ...data
    })).sort((a, b) => a.date.localeCompare(b.date));

    // 5. Risk Metrics
    const riskMetrics = await db
      .select({
        maxDrawdown: sql<number>`MIN(CAST(${trades.realizedPnl} AS DECIMAL))`,
        maxProfit: sql<number>`MAX(CAST(${trades.realizedPnl} AS DECIMAL))`,
        avgWin: sql<number>`AVG(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN CAST(${trades.realizedPnl} AS DECIMAL) END)`,
        avgLoss: sql<number>`AVG(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) < 0 THEN CAST(${trades.realizedPnl} AS DECIMAL) END)`
      })
      .from(trades)
      .where(dateCondition)
      .then(rows => rows[0]);

    // 6. Trade Type Performance
    const tradeTypePerformance = await db
      .select({
        type: trades.type,
        totalTrades: count(),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(trades)
      .where(dateCondition)
      .groupBy(trades.type);

    // 7. Monthly Summary - Simplified with JavaScript processing
    const monthlyStartDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    const yearlyTrades = await db
      .select()
      .from(trades)
      .where(and(
        eq(trades.portfolioId, portfolioId),
        gte(trades.openTime, monthlyStartDate)
      ))
      .orderBy(trades.openTime);

    // Process monthly data in JavaScript
    const monthlyMap = new Map<string, { totalTrades: number; totalPnl: number; wins: number; losses: number }>();
    
    yearlyTrades.forEach(trade => {
      const month = trade.openTime.toISOString().substring(0, 7); // YYYY-MM format
      const pnl = Number(trade.realizedPnl) || 0;
      
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, { totalTrades: 0, totalPnl: 0, wins: 0, losses: 0 });
      }
      
      const monthData = monthlyMap.get(month)!;
      monthData.totalTrades++;
      monthData.totalPnl += pnl;
      if (pnl > 0) monthData.wins++;
      else if (pnl < 0) monthData.losses++;
    });
    
    const monthlySummary = Array.from(monthlyMap.entries()).map(([month, data]) => ({
      month,
      totalTrades: data.totalTrades,
      totalPnl: data.totalPnl,
      winRate: data.totalTrades > 0 ? Math.round((data.wins * 100) / data.totalTrades) : 0
    })).sort((a, b) => a.month.localeCompare(b.month));

    // Calculate overall win rate
    const winLossData = await db
      .select({
        wins: sql<number>`COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END)`,
        losses: sql<number>`COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) < 0 THEN 1 END)`,
        breakeven: sql<number>`COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) = 0 THEN 1 END)`
      })
      .from(trades)
      .where(dateCondition)
      .then(rows => rows[0]);

    const winRate = winLossData.wins + winLossData.losses > 0 
      ? Math.round((winLossData.wins * 100) / (winLossData.wins + winLossData.losses))
      : 0;

    // Compile analytics data
    const analyticsData = {
      success: true,
      timeframe,
      portfolio: {
        id: portfolio.id,
        name: portfolio.name,
        balance: portfolio.balance
      },
      overview: {
        totalTrades: Number(overviewStats.totalTrades) || 0,
        totalVolume: Number(overviewStats.totalVolume) || 0,
        totalPnl: Number(overviewStats.totalRealizedPnl) || 0,
        unrealizedPnl: Number(overviewStats.totalUnrealizedPnl) || 0,
        avgTradeSize: Number(overviewStats.avgTradeSize) || 0,
        winRate
      },
      performance: {
        daily: dailyPerformance.map(d => ({
          date: d.date,
          totalTrades: Number(d.totalTrades),
          totalPnl: Number(d.totalPnl) || 0,
          wins: Number(d.wins),
          losses: Number(d.losses)
        })),
        monthly: monthlySummary.map(m => ({
          month: m.month,
          totalTrades: Number(m.totalTrades),
          totalPnl: Number(m.totalPnl) || 0,
          winRate: Number(m.winRate) || 0
        }))
      },
      statusDistribution: statusDistribution.map(s => ({
        status: s.status,
        count: Number(s.count),
        totalPnl: Number(s.totalPnl) || 0
      })),
      symbolPerformance: symbolPerformance.map(s => ({
        symbol: s.symbol,
        totalTrades: Number(s.totalTrades),
        totalPnl: Number(s.totalPnl) || 0,
        avgPnl: Number(s.avgPnl) || 0,
        winRate: Number(s.winRate) || 0
      })),
      tradeTypePerformance: tradeTypePerformance.map(t => ({
        type: t.type,
        totalTrades: Number(t.totalTrades),
        totalPnl: Number(t.totalPnl) || 0,
        avgPnl: Number(t.avgPnl) || 0,
        winRate: Number(t.winRate) || 0
      })),
      riskMetrics: {
        maxDrawdown: Number(riskMetrics.maxDrawdown) || 0,
        maxProfit: Number(riskMetrics.maxProfit) || 0,
        avgWin: Number(riskMetrics.avgWin) || 0,
        avgLoss: Number(riskMetrics.avgLoss) || 0,
        profitFactor: riskMetrics.avgLoss !== 0 
          ? Math.abs(Number(riskMetrics.avgWin) / Number(riskMetrics.avgLoss))
          : 0,
        winLossRatio: riskMetrics.avgLoss !== 0 
          ? Math.abs(Number(riskMetrics.avgWin) / Number(riskMetrics.avgLoss))
          : 0
      },
      winLossBreakdown: {
        wins: Number(winLossData.wins),
        losses: Number(winLossData.losses),
        breakeven: Number(winLossData.breakeven)
      }
    };

    // Cache the result
    setCachedData(cacheKey, analyticsData);

    return NextResponse.json(analyticsData);

  } catch (error) {
    console.error('Analytics API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Clean up old cache entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of analyticsCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      analyticsCache.delete(key);
    }
  }
  
  // Clean up rate limit entries
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, CACHE_TTL);