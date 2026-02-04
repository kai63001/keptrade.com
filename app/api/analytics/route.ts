import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { 
  trades, 
  portfolios,
  playbooks,
  tradePlaybooks,
  tradePsychology,
  userPreferences
} from '@/lib/db/schema';
import { eq, and, gte, sql, desc, count, sum, avg } from 'drizzle-orm';
import { normalizeBreakevenSettings, isBreakevenTrade } from '@/lib/utils/breakeven';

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

/**
 * Handle GET requests for portfolio analytics and return compiled analytics for the authenticated user.
 *
 * Processes the request's query parameters (`portfolioId`, optional `timeframe`), validates authentication and rate limits,
 * aggregates trades and related data across multiple dimensions (overview, performance, status, symbols, risk, playbooks,
 * emotional and temporal analyses), and returns a consolidated analytics payload.
 *
 * @param request - The incoming NextRequest containing query parameters (`portfolioId` required, `timeframe` optional).
 * @returns A NextResponse with a JSON analytics payload on success (structured sections such as `overview`, `performance`,
 * `riskMetrics`, `playbookPerformance`, `emotionalAnalysis`, and `temporalPerformance`). On failure returns JSON with an
 * `error` message and an appropriate HTTP status (401 Unauthorized, 400 Bad Request, 404 Not Found, 429 Rate Limit,
 * or 500 Internal Server Error).
 */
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

    const preferences = await db.query.userPreferences.findFirst({
      where: eq(userPreferences.userId, clerkUser.id),
      columns: {
        breakevenType: true,
        breakevenFrom: true,
        breakevenTo: true,
      },
    });

    const breakevenSettings = normalizeBreakevenSettings(preferences);

    const { startDate } = getDateRange(timeframe);

    // Build date filter condition
    const dateCondition = startDate
      ? and(eq(trades.portfolioId, portfolioId), gte(trades.createdAt, startDate))
      : eq(trades.portfolioId, portfolioId);

    const tradesForClassification = await db
      .select({
        id: trades.id,
        realizedPnl: trades.realizedPnl,
        totalFees: trades.totalFees,
        status: trades.status,
        initialQuantity: trades.initialQuantity,
        averageEntryPrice: trades.averageEntryPrice,
      })
      .from(trades)
      .where(dateCondition);

    const tradeOutcomeMap = new Map<string, { outcome: 'win' | 'loss' | 'breakeven' | null; netPnl: number }>();
    let classifiedWins = 0;
    let classifiedLosses = 0;
    let classifiedBreakeven = 0;

    tradesForClassification.forEach(trade => {
      const netPnl = Number(trade.realizedPnl || '0') - Number(trade.totalFees || '0');
      const isClosed = trade.status === 'COMPLETED' || trade.status === 'CANCELLED';
      const hasOutcome = isClosed || netPnl !== 0;

      if (!hasOutcome) {
        tradeOutcomeMap.set(trade.id, { outcome: null, netPnl });
        return;
      }

      const breakevenMatch = isClosed && isBreakevenTrade(
        netPnl,
        {
          initialQuantity: trade.initialQuantity,
          averageEntryPrice: trade.averageEntryPrice,
        },
        breakevenSettings
      );

      if (breakevenMatch) {
        classifiedBreakeven++;
        tradeOutcomeMap.set(trade.id, { outcome: 'breakeven', netPnl });
        return;
      }

      if (netPnl > 0) {
        classifiedWins++;
        tradeOutcomeMap.set(trade.id, { outcome: 'win', netPnl });
        return;
      }

      if (netPnl < 0) {
        classifiedLosses++;
        tradeOutcomeMap.set(trade.id, { outcome: 'loss', netPnl });
        return;
      }

      tradeOutcomeMap.set(trade.id, { outcome: null, netPnl });
    });

    const playbookAssignments = await db
      .select({
        playbookId: tradePlaybooks.playbookId,
        tradeId: tradePlaybooks.tradeId,
      })
      .from(tradePlaybooks)
      .innerJoin(trades, eq(tradePlaybooks.tradeId, trades.id))
      .where(dateCondition);

    const playbookOutcomeCounts = new Map<string, { wins: number; losses: number; breakeven: number }>();

    playbookAssignments.forEach(({ playbookId, tradeId }) => {
      if (!playbookId) {
        return;
      }

      const outcomeRecord = tradeOutcomeMap.get(tradeId);
      if (!outcomeRecord || !outcomeRecord.outcome) {
        return;
      }

      const counts = playbookOutcomeCounts.get(playbookId) || { wins: 0, losses: 0, breakeven: 0 };
      if (outcomeRecord.outcome === 'win') {
        counts.wins += 1;
      } else if (outcomeRecord.outcome === 'loss') {
        counts.losses += 1;
      } else if (outcomeRecord.outcome === 'breakeven') {
        counts.breakeven += 1;
      }

      playbookOutcomeCounts.set(playbookId, counts);
    });

    // 1. Overview Statistics
    const overviewStats = await db
      .select({
        totalTrades: count(),
        totalVolume: sum(sql`CAST(${trades.initialQuantity} AS DECIMAL)`),
        totalRealizedPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalUnrealizedPnl: sum(sql`CAST(${trades.unrealizedPnl} AS DECIMAL)`),
        totalFees: sum(sql`CAST(${trades.totalFees} AS DECIMAL)`),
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
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalFees: sum(sql`CAST(${trades.totalFees} AS DECIMAL)`)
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
        totalFees: sum(sql`CAST(${trades.totalFees} AS DECIMAL)`),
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
    const chartStartDate = startDate ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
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
    const hourlyBuckets = Array.from({ length: 24 }, () => ({ totalPnl: 0, trades: 0, wins: 0 }));
    const durationBucketConfig = [
      { key: 'lt1h', labelKey: 'lt1h', minHours: 0, maxHours: 1 },
      { key: '1to4h', labelKey: '1to4h', minHours: 1, maxHours: 4 },
      { key: '4to12h', labelKey: '4to12h', minHours: 4, maxHours: 12 },
      { key: '12to24h', labelKey: '12to24h', minHours: 12, maxHours: 24 },
      { key: '1to3d', labelKey: '1to3d', minHours: 24, maxHours: 72 },
      { key: '3to7d', labelKey: '3to7d', minHours: 72, maxHours: 168 },
      { key: 'gt7d', labelKey: 'gt7d', minHours: 168, maxHours: null }
    ];
    const durationBucketStats = durationBucketConfig.map(bucket => ({
      ...bucket,
      totalTrades: 0,
      totalPnl: 0,
      wins: 0,
    }));
    const durationScatter: Array<{ tradeId: string; durationHours: number; netPnl: number; openTime: string; closeTime: string | null }> = [];
    let totalDurationHours = 0;
    let closedTradeCount = 0;
    
    recentTrades.forEach(trade => {
      const date = trade.openTime.toISOString().split('T')[0];
      const realizedPnl = Number(trade.realizedPnl) || 0;
      const fees = Number(trade.totalFees) || 0;
      const pnl = realizedPnl - fees; // Use net P&L for consistency
      
      if (!dailyMap.has(date)) {
        dailyMap.set(date, { totalTrades: 0, totalPnl: 0, wins: 0, losses: 0 });
      }
      
      const day = dailyMap.get(date)!;
      day.totalTrades++;
      day.totalPnl += pnl;
      if (pnl > 0) day.wins++;
      else if (pnl < 0) day.losses++;

      const hourUtc = trade.openTime.getUTCHours();
      if (!Number.isNaN(hourUtc) && hourUtc >= 0 && hourUtc < hourlyBuckets.length) {
        const hourBucket = hourlyBuckets[hourUtc];
        hourBucket.trades += 1;
        hourBucket.totalPnl += pnl;
        if (pnl > 0) {
          hourBucket.wins += 1;
        }
      }

      if (trade.closeTime instanceof Date) {
        const durationMs = trade.closeTime.getTime() - trade.openTime.getTime();
        if (durationMs > 0) {
          const durationHours = durationMs / (1000 * 60 * 60);
          totalDurationHours += durationHours;
          closedTradeCount += 1;

          if (durationScatter.length < 400) {
            durationScatter.push({
              tradeId: trade.id,
              durationHours,
              netPnl: pnl,
              openTime: trade.openTime.toISOString(),
              closeTime: trade.closeTime.toISOString(),
            });
          }

          const matchedBucket = durationBucketStats.find(bucket => {
            const meetsMin = durationHours >= bucket.minHours;
            const meetsMax = bucket.maxHours === null || durationHours < bucket.maxHours;
            return meetsMin && meetsMax;
          });

          if (matchedBucket) {
            matchedBucket.totalTrades += 1;
            matchedBucket.totalPnl += pnl;
            if (pnl > 0) {
              matchedBucket.wins += 1;
            }
          }
        }
      }
    });

    const dailyPerformance = Array.from(dailyMap.entries()).map(([date, data]) => ({
      date,
      ...data
    })).sort((a, b) => a.date.localeCompare(b.date));

    // Aggregate profit/loss for risk metrics that require totals (using net P&L)
    const pnlTotals = await db
      .select({
        grossProfit: sql<number>`COALESCE(SUM(CASE WHEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) > 0 THEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) END), 0)`,
        grossLoss: sql<number>`COALESCE(SUM(CASE WHEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) < 0 THEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) END), 0)`,
        totalFees: sql<number>`COALESCE(SUM(CAST(${trades.totalFees} AS DECIMAL)), 0)`
      })
      .from(trades)
      .where(dateCondition)
      .then(rows => rows[0]);

    // Build equity curve for drawdown (cumulative net PnL over time)
    const tradesForDrawdown = await db
      .select({
        realizedPnl: trades.realizedPnl,
        totalFees: trades.totalFees,
        openTime: trades.openTime
      })
      .from(trades)
      .where(dateCondition)
      .orderBy(trades.openTime);

    let runningEquity = 0;
    let peakEquity = 0;
    let maxDrawdown = 0;
    tradesForDrawdown.forEach(trade => {
      const realizedPnl = Number(trade.realizedPnl) || 0;
      const fees = Number(trade.totalFees) || 0;
      const pnl = realizedPnl - fees; // Use net P&L for drawdown calculation
      runningEquity += pnl;
      peakEquity = Math.max(peakEquity, runningEquity);
      const drawdown = runningEquity - peakEquity;
      if (drawdown < maxDrawdown) {
        maxDrawdown = drawdown;
      }
    });

    // 5. Risk Metrics (using net P&L)
    const riskMetrics = await db
      .select({
        largestLossTrade: sql<number>`MIN(CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL))`,
        maxProfit: sql<number>`MAX(CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL))`,
        avgWin: sql<number>`AVG(CASE WHEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) > 0 THEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) END)`,
        avgLoss: sql<number>`AVG(CASE WHEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) < 0 THEN (CAST(${trades.realizedPnl} AS DECIMAL) - CAST(${trades.totalFees} AS DECIMAL)) END)`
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
        totalFees: sum(sql`CAST(${trades.totalFees} AS DECIMAL)`),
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
    const monthlyStartDate = startDate ?? new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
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
      const realizedPnl = Number(trade.realizedPnl) || 0;
      const fees = Number(trade.totalFees) || 0;
      const pnl = realizedPnl - fees; // Use net P&L for consistency
      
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

    const hourlyPerformance = hourlyBuckets.map((bucket, hour) => {
      const tradesCount = bucket.trades;
      const totalPnl = Number(bucket.totalPnl);
      const avgPnl = tradesCount > 0 ? totalPnl / tradesCount : 0;
      const winRatePct = tradesCount > 0 ? (bucket.wins * 100) / tradesCount : 0;
      return {
        hour,
        totalPnl,
        avgPnl,
        winRate: winRatePct,
        trades: tradesCount,
      };
    });

    const bestHourCandidate = hourlyPerformance.reduce<typeof hourlyPerformance[number] | null>((best, current) => {
      if (!best) return current;
      if (current.avgPnl > best.avgPnl) return current;
      if (current.avgPnl === best.avgPnl && current.trades > best.trades) return current;
      return best;
    }, null);

    const durationBuckets = durationBucketStats.map(bucket => {
      const tradesCount = bucket.totalTrades;
      const totalPnl = Number(bucket.totalPnl);
      const avgPnl = tradesCount > 0 ? totalPnl / tradesCount : 0;
      const winRatePct = tradesCount > 0 ? (bucket.wins * 100) / tradesCount : 0;
      return {
        key: bucket.key,
        labelKey: bucket.labelKey,
        minHours: bucket.minHours,
        maxHours: bucket.maxHours,
        totalTrades: tradesCount,
        totalPnl,
        avgPnl,
        winRate: winRatePct,
      };
    });

    const bestDurationBucketCandidate = durationBuckets.reduce<typeof durationBuckets[number] | null>((best, current) => {
      if (!best) return current;
      if (current.avgPnl > best.avgPnl) return current;
      if (current.avgPnl === best.avgPnl && current.totalTrades > best.totalTrades) return current;
      return best;
    }, null);

    durationScatter.sort((a, b) => a.durationHours - b.durationHours);

    const averageDurationHours = closedTradeCount > 0 ? totalDurationHours / closedTradeCount : 0;

    // Calculate overall win rate
    const totalOutcomeTrades = classifiedWins + classifiedLosses;
    const winRate = totalOutcomeTrades > 0
      ? (classifiedWins * 100) / totalOutcomeTrades
      : 0;

    // 8. Playbook Performance Analysis (Fixed - Optimized)
    const playbookPerformance = await db
      .select({
        playbookId: tradePlaybooks.playbookId,
        playbookName: playbooks.name,
        totalTrades: count(),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalFees: sum(sql`CAST(${trades.totalFees} AS DECIMAL)`),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `,
        complianceRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN ${tradePlaybooks.overallCompliance} = true THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `,
        wins: sql<number>`COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END)`,
        losses: sql<number>`COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) < 0 THEN 1 END)`,
        breakeven: sql<number>`COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) = 0 THEN 1 END)`
      })
      .from(tradePlaybooks)
      .leftJoin(trades, eq(tradePlaybooks.tradeId, trades.id))
      .leftJoin(playbooks, eq(tradePlaybooks.playbookId, playbooks.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`
      ))
      .groupBy(tradePlaybooks.playbookId, playbooks.name)
      .orderBy(desc(sql`sum(CAST(${trades.realizedPnl} AS DECIMAL))`));

    // 9. Playbook Compliance Analysis (Fixed)
    const playbookComplianceData = await db
      .select({
        totalTradesWithPlaybooks: count(),
        compliantTrades: sql<number>`COUNT(CASE WHEN ${tradePlaybooks.overallCompliance} = true THEN 1 END)`,
        nonCompliantTrades: sql<number>`COUNT(CASE WHEN ${tradePlaybooks.overallCompliance} = false THEN 1 END)`,
        avgCompliantPnl: sql<number>`AVG(CASE WHEN ${tradePlaybooks.overallCompliance} = true THEN CAST(${trades.realizedPnl} AS DECIMAL) END)`,
        avgNonCompliantPnl: sql<number>`AVG(CASE WHEN ${tradePlaybooks.overallCompliance} = false THEN CAST(${trades.realizedPnl} AS DECIMAL) END)`
      })
      .from(tradePlaybooks)
      .leftJoin(trades, eq(tradePlaybooks.tradeId, trades.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`
      ))
      .then(rows => rows[0]);

    // 10. Most Used Playbooks
    const mostUsedPlaybooks = await db
      .select({
        playbookId: playbooks.id,
        playbookName: playbooks.name,
        usageCount: count(tradePlaybooks.id),
        successRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `,
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`)
      })
      .from(playbooks)
      .leftJoin(tradePlaybooks, eq(playbooks.id, tradePlaybooks.playbookId))
      .leftJoin(trades, eq(tradePlaybooks.tradeId, trades.id))
      .where(and(eq(playbooks.userId, clerkUser.id), dateCondition))
      .groupBy(playbooks.id, playbooks.name)
      .orderBy(desc(sql`count(${tradePlaybooks.id})`));

    // Calculate overall compliance rate
    const overallComplianceRate = playbookComplianceData?.totalTradesWithPlaybooks && playbookComplianceData.totalTradesWithPlaybooks > 0
      ? Math.round((Number(playbookComplianceData.compliantTrades) * 100) / Number(playbookComplianceData.totalTradesWithPlaybooks))
      : 0;

    const grossProfit = Number(pnlTotals?.grossProfit) || 0;
    const grossLoss = Number(pnlTotals?.grossLoss) || 0;
    const profitFactor = grossLoss < 0 ? grossProfit / Math.abs(grossLoss) : 0;
    const avgWinValue = Number(riskMetrics.avgWin) || 0;
    const avgLossValue = Number(riskMetrics.avgLoss) || 0;
    const winLossRatio = avgLossValue !== 0 ? Math.abs(avgWinValue / avgLossValue) : 0;
    const calculatedMaxDrawdown = Math.abs(maxDrawdown);

    // 11. Emotional Analysis - Emotion Before Trading
    const emotionAnalysis = await db
      .select({
        emotionBefore: tradePsychology.emotionBefore,
        count: count(),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(tradePsychology)
      .leftJoin(trades, eq(tradePsychology.tradeId, trades.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`,
        sql`${tradePsychology.emotionBefore} IS NOT NULL`
      ))
      .groupBy(tradePsychology.emotionBefore)
      .orderBy(desc(sql`count(*)`));

    // 12. Emotion After Trading Analysis
    const emotionAfterAnalysis = await db
      .select({
        emotionAfter: tradePsychology.emotionAfter,
        count: count(),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(tradePsychology)
      .leftJoin(trades, eq(tradePsychology.tradeId, trades.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`,
        sql`${tradePsychology.emotionAfter} IS NOT NULL`
      ))
      .groupBy(tradePsychology.emotionAfter)
      .orderBy(desc(sql`count(*)`));

    // 13. Confidence Level Analysis
    const confidenceLevelAnalysis = await db
      .select({
        confidenceLevel: tradePsychology.confidenceLevel,
        count: count(),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(tradePsychology)
      .leftJoin(trades, eq(tradePsychology.tradeId, trades.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`,
        sql`${tradePsychology.confidenceLevel} IS NOT NULL`
      ))
      .groupBy(tradePsychology.confidenceLevel)
      .orderBy(tradePsychology.confidenceLevel);

    // 14. Market Condition Analysis
    const marketConditionAnalysis = await db
      .select({
        marketCondition: tradePsychology.marketCondition,
        count: count(),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(tradePsychology)
      .leftJoin(trades, eq(tradePsychology.tradeId, trades.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`,
        sql`${tradePsychology.marketCondition} IS NOT NULL`
      ))
      .groupBy(tradePsychology.marketCondition)
      .orderBy(desc(sql`sum(CAST(${trades.realizedPnl} AS DECIMAL))`));

    // 15. Planned vs Unplanned Trades Analysis
    const planningAnalysis = await db
      .select({
        wasPlanned: tradePsychology.wasPlanned,
        count: count(),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(tradePsychology)
      .leftJoin(trades, eq(tradePsychology.tradeId, trades.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`
      ))
      .groupBy(tradePsychology.wasPlanned)
      .orderBy(desc(sql`sum(CAST(${trades.realizedPnl} AS DECIMAL))`));

    // 16. Rule Following Analysis
    const ruleFollowingAnalysis = await db
      .select({
        followedRules: tradePsychology.followedRules,
        count: count(),
        avgPnl: avg(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        totalPnl: sum(sql`CAST(${trades.realizedPnl} AS DECIMAL)`),
        winRate: sql<number>`
          ROUND(
            (COUNT(CASE WHEN CAST(${trades.realizedPnl} AS DECIMAL) > 0 THEN 1 END) * 100.0) / 
            NULLIF(COUNT(*), 0), 2
          )
        `
      })
      .from(tradePsychology)
      .leftJoin(trades, eq(tradePsychology.tradeId, trades.id))
      .where(and(
        eq(trades.portfolioId, portfolioId),
        startDate ? gte(trades.createdAt, startDate) : sql`TRUE`
      ))
      .groupBy(tradePsychology.followedRules)
      .orderBy(desc(sql`sum(CAST(${trades.realizedPnl} AS DECIMAL))`));

    // Compile analytics data
    const bestHour = bestHourCandidate && bestHourCandidate.trades > 0 ? bestHourCandidate : null;
    const bestDurationBucket = bestDurationBucketCandidate && bestDurationBucketCandidate.totalTrades > 0 ? bestDurationBucketCandidate : null;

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
        realizedPnl: Number(overviewStats.totalRealizedPnl) || 0,
        unrealizedPnl: Number(overviewStats.totalUnrealizedPnl) || 0,
        totalFees: Number(overviewStats.totalFees) || 0,
        totalPnl: (Number(overviewStats.totalRealizedPnl) || 0) - (Number(overviewStats.totalFees) || 0), // Net P&L for consistency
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
        totalPnl: Number(s.totalPnl) || 0,
        totalFees: Number(s.totalFees) || 0,
        netPnl: (Number(s.totalPnl) || 0) - (Number(s.totalFees) || 0)
      })),
      symbolPerformance: symbolPerformance.map(s => ({
        symbol: s.symbol,
        totalTrades: Number(s.totalTrades),
        totalPnl: Number(s.totalPnl) || 0,
        totalFees: Number(s.totalFees) || 0,
        avgPnl: Number(s.avgPnl) || 0,
        netPnl: (Number(s.totalPnl) || 0) - (Number(s.totalFees) || 0),
        winRate: Number(s.winRate) || 0
      })),
      tradeTypePerformance: tradeTypePerformance.map(t => ({
        type: t.type,
        totalTrades: Number(t.totalTrades),
        totalPnl: Number(t.totalPnl) || 0,
        totalFees: Number(t.totalFees) || 0,
        avgPnl: Number(t.avgPnl) || 0,
        netPnl: (Number(t.totalPnl) || 0) - (Number(t.totalFees) || 0),
        winRate: Number(t.winRate) || 0
      })),
      riskMetrics: {
        maxDrawdown: calculatedMaxDrawdown,
        maxProfit: Number(riskMetrics.maxProfit) || 0,
        avgWin: avgWinValue,
        avgLoss: avgLossValue,
        profitFactor,
        winLossRatio
      },
      winLossBreakdown: {
        wins: classifiedWins,
        losses: classifiedLosses,
        breakeven: classifiedBreakeven,
      },
      playbookPerformance: playbookPerformance.map(p => {
        const outcomeCounts = p.playbookId ? playbookOutcomeCounts.get(p.playbookId) : undefined;
        const wins = outcomeCounts?.wins ?? Number(p.wins);
        const losses = outcomeCounts?.losses ?? Number(p.losses);
        const breakeven = outcomeCounts?.breakeven ?? Number(p.breakeven);
        const outcomeTotal = wins + losses;
        const adjustedWinRate = outcomeTotal > 0 ? Math.round((wins * 100) / outcomeTotal) : 0;

        return {
          playbookId: p.playbookId,
          playbookName: p.playbookName || 'Unknown Playbook',
          totalTrades: Number(p.totalTrades),
          totalPnl: Number(p.totalPnl) || 0,
          totalFees: Number(p.totalFees) || 0,
          netPnl: (Number(p.totalPnl) || 0) - (Number(p.totalFees) || 0),
          avgPnl: Number(p.avgPnl) || 0,
          winRate: adjustedWinRate,
          complianceRate: Number(p.complianceRate) || 0,
          wins,
          losses,
          breakeven,
        };
      }),
      playbookCompliance: {
        totalTradesWithPlaybooks: Number(playbookComplianceData?.totalTradesWithPlaybooks) || 0,
        compliantTrades: Number(playbookComplianceData?.compliantTrades) || 0,
        nonCompliantTrades: Number(playbookComplianceData?.nonCompliantTrades) || 0,
        overallComplianceRate,
        avgCompliantPnl: Number(playbookComplianceData?.avgCompliantPnl) || 0,
        avgNonCompliantPnl: Number(playbookComplianceData?.avgNonCompliantPnl) || 0
      },
      mostUsedPlaybooks: mostUsedPlaybooks.map(p => {
        const outcomeCounts = p.playbookId ? playbookOutcomeCounts.get(p.playbookId) : undefined;
        const wins = outcomeCounts?.wins ?? 0;
        const losses = outcomeCounts?.losses ?? 0;
        const attempts = wins + losses;
        const successRate = attempts > 0 ? Math.round((wins * 100) / attempts) : 0;

        return {
          playbookId: p.playbookId,
          playbookName: p.playbookName || 'Unknown Playbook',
          usageCount: Number(p.usageCount),
          successRate,
          avgPnl: Number(p.avgPnl) || 0,
        };
      }),
      emotionalAnalysis: {
        emotionsBefore: emotionAnalysis.map(e => ({
          emotion: e.emotionBefore || 'Unknown',
          count: Number(e.count),
          avgPnl: Number(e.avgPnl) || 0,
          totalPnl: Number(e.totalPnl) || 0,
          winRate: Number(e.winRate) || 0
        })),
        emotionsAfter: emotionAfterAnalysis.map(e => ({
          emotion: e.emotionAfter || 'Unknown',
          count: Number(e.count),
          avgPnl: Number(e.avgPnl) || 0,
          totalPnl: Number(e.totalPnl) || 0,
          winRate: Number(e.winRate) || 0
        })),
        confidenceLevels: confidenceLevelAnalysis.map(c => ({
          level: Number(c.confidenceLevel) || 0,
          count: Number(c.count),
          avgPnl: Number(c.avgPnl) || 0,
          totalPnl: Number(c.totalPnl) || 0,
          winRate: Number(c.winRate) || 0
        })),
        marketConditions: marketConditionAnalysis.map(m => ({
          condition: m.marketCondition || 'Unknown',
          count: Number(m.count),
          avgPnl: Number(m.avgPnl) || 0,
          totalPnl: Number(m.totalPnl) || 0,
          winRate: Number(m.winRate) || 0
        })),
        planningAnalysis: planningAnalysis.map(p => ({
          wasPlanned: Boolean(p.wasPlanned),
          count: Number(p.count),
          avgPnl: Number(p.avgPnl) || 0,
          totalPnl: Number(p.totalPnl) || 0,
          winRate: Number(p.winRate) || 0
        })),
        ruleFollowing: ruleFollowingAnalysis.map(r => ({
          followedRules: Boolean(r.followedRules),
          count: Number(r.count),
          avgPnl: Number(r.avgPnl) || 0,
          totalPnl: Number(r.totalPnl) || 0,
          winRate: Number(r.winRate) || 0
        }))
      },
      temporalPerformance: {
        hourly: hourlyPerformance,
        bestHour,
        durationBuckets,
        bestDurationBucket,
        durationScatter,
        averageDurationHours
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