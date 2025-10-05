'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useUser } from '@clerk/nextjs';
import { useUserTimePreferences } from '@/hooks/useUserTimePreferences';
import { useUserPlan } from '@/hooks/useUserPlan';
import { formatDateOnly } from '@/lib/utils/timezone';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActivePortfolio } from '@/store/portfolio-store';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { UpgradeModal } from '@/components/ui/upgrade-modal';
import { 
  Line,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid, 
  Tooltip, 
  Legend,
  ReferenceLine,
  ScatterChart,
  Scatter,
  ZAxis,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from 'recharts';
import { 
  DollarSign, 
  Target, 
  Activity, 
  RefreshCw,
  AlertTriangle,
  Shield,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart as PieChartIcon,
  Calendar,
  Award,
  Star,
  Percent,
  BookOpen,
  CheckCircle,
  Users,
  Heart,
  Brain,
  TrendingUp as TrendUp,
  Smile,
  Meh,
  Gauge,
  ScatterChart as ScatterChartIcon,
  Radar as RadarIcon,
  Timer,
  Clock,
  Sparkles
} from 'lucide-react';

// Types
interface AnalyticsData {
  success: boolean;
  timeframe: string;
  portfolio: {
    id: string;
    name: string;
    balance: string;
  };
  overview: {
    totalTrades: number;
    totalVolume: number;
    totalPnl: number; // Net P&L (realizedPnl - fees)
    unrealizedPnl: number;
    avgTradeSize: number;
    winRate: number;
  };
  performance: {
    daily: Array<{
      date: string;
      totalTrades: number;
      totalPnl: number;
      wins: number;
      losses: number;
    }>;
    monthly: Array<{
      month: string;
      totalTrades: number;
      totalPnl: number;
      winRate: number;
    }>;
  };
  statusDistribution: Array<{
    status: string;
    count: number;
    totalPnl: number;
  }>;
  symbolPerformance: Array<{
    symbol: string;
    totalTrades: number;
    totalPnl: number;
    avgPnl: number;
    winRate: number;
  }>;
  tradeTypePerformance: Array<{
    type: string;
    totalTrades: number;
    totalPnl: number;
    avgPnl: number;
    winRate: number;
  }>;
  riskMetrics: {
    maxDrawdown: number;
    maxProfit: number;
    avgWin: number;
    avgLoss: number;
    profitFactor: number;
    winLossRatio: number;
  };
  winLossBreakdown: {
    wins: number;
    losses: number;
    breakeven: number;
  };
  playbookPerformance: Array<{
    playbookId: string;
    playbookName: string;
    totalTrades: number;
    totalPnl: number;
    avgPnl: number;
    winRate: number;
    complianceRate: number;
    wins: number;
    losses: number;
    breakeven: number;
  }>;
  playbookCompliance: {
    totalTradesWithPlaybooks: number;
    compliantTrades: number;
    nonCompliantTrades: number;
    overallComplianceRate: number;
    avgCompliantPnl: number;
    avgNonCompliantPnl: number;
  };
  mostUsedPlaybooks: Array<{
    playbookId: string;
    playbookName: string;
    usageCount: number;
    successRate: number;
    avgPnl: number;
  }>;
  emotionalAnalysis: {
    emotionsBefore: Array<{
      emotion: string;
      count: number;
      avgPnl: number;
      totalPnl: number;
      winRate: number;
    }>;
    emotionsAfter: Array<{
      emotion: string;
      count: number;
      avgPnl: number;
      totalPnl: number;
      winRate: number;
    }>;
    confidenceLevels: Array<{
      level: number;
      count: number;
      avgPnl: number;
      totalPnl: number;
      winRate: number;
    }>;
    marketConditions: Array<{
      condition: string;
      count: number;
      avgPnl: number;
      totalPnl: number;
      winRate: number;
    }>;
    planningAnalysis: Array<{
      wasPlanned: boolean;
      count: number;
      avgPnl: number;
      totalPnl: number;
      winRate: number;
    }>;
    ruleFollowing: Array<{
      followedRules: boolean;
      count: number;
      avgPnl: number;
      totalPnl: number;
      winRate: number;
    }>;
  };
  temporalPerformance?: {
    hourly: Array<{
      hour: number;
      totalPnl: number;
      avgPnl: number;
      winRate: number;
      trades: number;
    }>;
    bestHour: {
      hour: number;
      totalPnl: number;
      avgPnl: number;
      winRate: number;
      trades: number;
    } | null;
    durationBuckets: Array<{
      key: string;
      labelKey: string;
      minHours: number;
      maxHours: number | null;
      totalTrades: number;
      totalPnl: number;
      avgPnl: number;
      winRate: number;
    }>;
    bestDurationBucket: {
      key: string;
      labelKey: string;
      minHours: number;
      maxHours: number | null;
      totalTrades: number;
      totalPnl: number;
      avgPnl: number;
      winRate: number;
    } | null;
    durationScatter: Array<{
      tradeId: string;
      durationHours: number;
      netPnl: number;
      openTime: string;
      closeTime: string | null;
    }>;
    averageDurationHours: number;
  };
}

type DailyChartPoint = {
  date: string;
  totalPnl: number;
  totalTrades: number;
  wins: number;
  losses: number;
  cumulative: number;
  winRate: number;
  rollingAvg: number;
};

// Helper functions for data validation and formatting
const safeNumber = (value: unknown): number => {
  const num = Number(value);
  return isNaN(num) || !isFinite(num) ? 0 : num;
};





const formatCurrencyValue = (value: unknown, locale: string = 'en-US'): string => {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safeNumber(value));
};


const formatWinRate = (value: unknown): string => {
  return `${safeNumber(value).toFixed(1)}%`;
};

const formatNumber = (value: unknown): string => {
  return safeNumber(value).toLocaleString();
};

const getTrendIcon = (value: number) => {
  if (value > 0) return <ArrowUpRight className="h-4 w-4 text-green-600" />;
  if (value < 0) return <ArrowDownRight className="h-4 w-4 text-red-600" />;
  return <Minus className="h-4 w-4 text-gray-400" />;
};

const getTrendColor = (value: number) => {
  if (value > 0) return 'text-green-600';
  if (value < 0) return 'text-red-600';
  return 'text-muted-foreground';
};


const getPerformanceBadge = (profitFactor: number, translate: (key: string) => string) => {
  if (profitFactor >= 2) return { label: translate('overviewCards.winLoss.badges.excellent'), class: 'bg-green-600 text-white' };
  if (profitFactor >= 1.5) return { label: translate('overviewCards.winLoss.badges.good'), class: 'bg-blue-600 text-white' };
  if (profitFactor >= 1) return { label: translate('overviewCards.winLoss.badges.profitable'), class: 'bg-yellow-600 text-white' };
  return { label: translate('overviewCards.winLoss.badges.needsWork'), class: 'bg-red-600 text-white' };
};

const AnalyticsPage = () => {
  const t = useTranslations('dashboardAnalytics');
  const locale = useLocale();
  const formatCurrency = useCallback((value: unknown) => formatCurrencyValue(value, locale), [locale]);
  const { user } = useUser();
  const { preferences } = useUserTimePreferences();
  const activePortfolio = useActivePortfolio();
  const [timeframe, setTimeframe] = useState<string>('30d');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const { data: userPlan, isLoading: planLoading } = useUserPlan();
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const currentPlan = userPlan?.plan ?? 'FREE';
  const canAccessAdvancedAnalytics = userPlan?.limits?.canUseAdvancedFeatures ?? false;
  const showPlanSkeleton = planLoading && !userPlan;

  // Load analytics data
  const loadAnalytics = useCallback(async () => {
    if (!activePortfolio?.id) {
      setError(t('errors.noPortfolio'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `/api/analytics?portfolioId=${activePortfolio.id}&timeframe=${timeframe}`
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || t('errors.loadFailed'));
      }

      const data = await response.json();
      setAnalyticsData(data);
    } catch (err) {
      if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError(t('errors.loadFailed'));
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activePortfolio?.id, timeframe, t]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Helper function to calculate Sharpe ratio (simplified)
  const calculateSharpeRatio = useCallback((returns: number[]): number => {
    if (returns.length < 2) return 0;
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    return stdDev !== 0 ? mean / stdDev : 0;
  }, []);

  // Comprehensive memoized calculations
  const analyticsMetrics = useMemo(() => {
    if (!analyticsData) return null;

    const overview = analyticsData.overview || {};
    const performance = analyticsData.performance || { daily: [], monthly: [] };
    const riskMetrics = analyticsData.riskMetrics || {};
    const winLossBreakdown = analyticsData.winLossBreakdown || { wins: 0, losses: 0, breakeven: 0 };
    const symbolPerformance = analyticsData.symbolPerformance || [];
    const tradeTypePerformance = analyticsData.tradeTypePerformance || [];
    const statusDistribution = analyticsData.statusDistribution || [];
    const playbookPerformance = analyticsData.playbookPerformance || [];
    const playbookCompliance = analyticsData.playbookCompliance || {
      totalTradesWithPlaybooks: 0,
      compliantTrades: 0,
      nonCompliantTrades: 0,
      overallComplianceRate: 0,
      avgCompliantPnl: 0,
      avgNonCompliantPnl: 0
    };
    const mostUsedPlaybooks = analyticsData.mostUsedPlaybooks || [];
    const emotionalAnalysis = analyticsData.emotionalAnalysis || {
      emotionsBefore: [],
      emotionsAfter: [],
      confidenceLevels: [],
      marketConditions: [],
      planningAnalysis: [],
      ruleFollowing: []
    };

    // Safe calculations with default values
    const totalPnl = safeNumber(overview.totalPnl);
    const unrealizedPnl = safeNumber(overview.unrealizedPnl);
    const totalTrades = safeNumber(overview.totalTrades);
    const avgTradeSize = safeNumber(overview.avgTradeSize);
    const totalVolume = safeNumber(overview.totalVolume);
    
    const maxProfit = safeNumber(riskMetrics.maxProfit);
    const maxDrawdown = safeNumber(riskMetrics.maxDrawdown);
    const avgWin = safeNumber(riskMetrics.avgWin);
    const avgLoss = safeNumber(riskMetrics.avgLoss);
    const profitFactor = safeNumber(riskMetrics.profitFactor);
    
    const wins = safeNumber(winLossBreakdown.wins);
    const losses = safeNumber(winLossBreakdown.losses);
    const breakeven = safeNumber(winLossBreakdown.breakeven);

    // Use win rate from API to ensure consistency with backend calculations
    const winRate = safeNumber(overview.winRate);

    // Process daily performance data with cumulative calculation
    const dailyChart: DailyChartPoint[] = (performance.daily || []).map((d, index) => {
      const pnl = safeNumber(d.totalPnl);
      return {
        date: d.date ? formatDateOnly(new Date(d.date), preferences) : t('charts.daily.defaultLabel', { index: index + 1 }),
        totalPnl: pnl,
        totalTrades: safeNumber(d.totalTrades),
        wins: safeNumber(d.wins),
        losses: safeNumber(d.losses),
        cumulative: 0, // Will be calculated below
        winRate: d.totalTrades > 0 ? Math.round((d.wins * 100) / d.totalTrades) : 0,
        rollingAvg: 0,
      };
    });

    // Calculate cumulative P&L and rolling metrics
    let cumulative = 0;
    const rollingWindow = 7;
    const rollingBuffer: number[] = [];
    let rollingSum = 0;
    dailyChart.forEach(d => {
      cumulative += d.totalPnl;
      d.cumulative = cumulative;

      rollingBuffer.push(d.totalPnl);
      rollingSum += d.totalPnl;
      if (rollingBuffer.length > rollingWindow) {
        const removed = rollingBuffer.shift();
        if (typeof removed === 'number') {
          rollingSum -= removed;
        }
      }
      d.rollingAvg = rollingBuffer.length > 0 ? rollingSum / rollingBuffer.length : 0;
    });

    let peakEquity = Number.NEGATIVE_INFINITY;
    let drawdownSpan = 0;
    let longestDrawdownSpan = 0;
    let maxDrawdownDepth = 0;
    const equityCurve = dailyChart.map(entry => {
      peakEquity = Math.max(peakEquity, entry.cumulative);
      const drawdown = entry.cumulative - peakEquity;
      if (drawdown < 0) {
        drawdownSpan += 1;
        longestDrawdownSpan = Math.max(longestDrawdownSpan, drawdownSpan);
        maxDrawdownDepth = Math.min(maxDrawdownDepth, drawdown);
      } else {
        drawdownSpan = 0;
      }

      return {
        date: entry.date,
        cumulative: entry.cumulative,
        rollingAvg: entry.rollingAvg,
        drawdown
      };
    });

    // Process monthly data
    const monthlyChart = (performance.monthly || []).map((m, index) => ({
      month: m.month ? new Date(m.month + '-01').toLocaleDateString(undefined, { 
        year: 'numeric', 
        month: 'short',
        timeZone: preferences.timezone
      }) : t('charts.monthly.defaultLabel', { index: index + 1 }),
      totalTrades: safeNumber(m.totalTrades),
      totalPnl: safeNumber(m.totalPnl),
      winRate: safeNumber(m.winRate)
    }));

    // Process symbol performance with safety and sort by performance
    const safeSymbolPerformance = symbolPerformance.map(s => ({
      symbol: s.symbol || t('commonLabels.unknownSymbol'),
      totalTrades: safeNumber(s.totalTrades),
      totalPnl: safeNumber(s.totalPnl),
      avgPnl: safeNumber(s.avgPnl),
      winRate: safeNumber(s.winRate)
    })).sort((a, b) => b.totalPnl - a.totalPnl);

    // Win/Loss distribution for pie chart
    const winLossChart = [
      { name: t('charts.winLoss.segments.wins'), value: wins, color: '#10b981' },
      { name: t('charts.winLoss.segments.losses'), value: losses, color: '#ef4444' },
      { name: t('charts.winLoss.segments.breakeven'), value: breakeven, color: '#6b7280' }
    ].filter(item => item.value > 0);

    // Additional metrics calculations
    const totalTradesExecuted = wins + losses + breakeven;
    const averageRisk = avgLoss !== 0 ? Math.abs(avgLoss) : 0;
    const riskRewardRatio = averageRisk !== 0 ? Math.abs(avgWin / averageRisk) : 0;
    const expectancy = totalTrades > 0 ? ((winRate / 100) * avgWin) + (((100 - winRate) / 100) * avgLoss) : 0;
    const sharpeRatio = dailyChart.length > 1 ? calculateSharpeRatio(dailyChart.map(d => d.totalPnl)) : 0;
    
    // Performance over time analysis
    const weeklyPerformance = dailyChart.reduce((acc, day, index) => {
      const weekIndex = Math.floor(index / 7);
      if (!acc[weekIndex]) acc[weekIndex] = { week: t('charts.weekly.defaultLabel', { index: weekIndex + 1 }), pnl: 0, trades: 0 };
      acc[weekIndex].pnl += day.totalPnl;
      acc[weekIndex].trades += day.totalTrades;
      return acc;
    }, [] as Array<{week: string; pnl: number; trades: number}>);
    
    // Best performing periods
    const defaultDay = { date: t('insights.noData'), totalPnl: 0, totalTrades: 0 };
    const bestDay = dailyChart.reduce((best, day) => day.totalPnl > best.totalPnl ? day : best, dailyChart[0] || defaultDay);
    const worstDay = dailyChart.reduce((worst, day) => day.totalPnl < worst.totalPnl ? day : worst, dailyChart[0] || defaultDay);

    // Weekday performance (Starter+ heatmap)
    const weekdayKeys: Array<'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'> = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const weekdayAccumulator = weekdayKeys.map(() => ({ totalPnl: 0, trades: 0, wins: 0 }));
    dailyChart.forEach(day => {
      const date = day.date ? new Date(day.date) : null;
      if (!date || Number.isNaN(date.getTime())) return;
      const index = date.getDay();
      const bucket = weekdayAccumulator[index];
      bucket.totalPnl += day.totalPnl;
      bucket.trades += day.totalTrades;
      bucket.wins += day.wins;
    });
    const weekdayPerformance = weekdayAccumulator.map((bucket, index) => {
      const trades = bucket.trades;
      const avgPnl = trades > 0 ? bucket.totalPnl / trades : 0;
      const winRatePct = trades > 0 ? (bucket.wins * 100) / trades : 0;
      return {
        label: t(`advanced.weekdayPerformance.days.${weekdayKeys[index]}`),
        key: weekdayKeys[index],
        totalPnl: bucket.totalPnl,
        avgPnl,
        winRate: winRatePct,
        trades
      };
    });

    // Streak calculations
    let currentWinStreak = 0;
    let currentLossStreak = 0;
    let bestWinStreak = 0;
    let bestLossStreak = 0;
    dailyChart.forEach(day => {
      if (day.totalPnl > 0) {
        currentWinStreak += 1;
        bestWinStreak = Math.max(bestWinStreak, currentWinStreak);
        currentLossStreak = 0;
      } else if (day.totalPnl < 0) {
        currentLossStreak += 1;
        bestLossStreak = Math.max(bestLossStreak, currentLossStreak);
        currentWinStreak = 0;
      } else {
        currentWinStreak = 0;
        currentLossStreak = 0;
      }
    });

    const streaks = {
      bestWinningStreak: bestWinStreak,
      worstLosingStreak: bestLossStreak,
      maxDrawdown: maxDrawdownDepth,
      longestDrawdownSpan
    };

    const temporalPerformance = analyticsData.temporalPerformance || {
      hourly: [],
      bestHour: null,
      durationBuckets: [],
      bestDurationBucket: null,
      durationScatter: [],
      averageDurationHours: 0,
    };

    const safeHourlyPerformance = (temporalPerformance.hourly ?? []).map(hour => ({
      hour: safeNumber(hour.hour),
      totalPnl: safeNumber(hour.totalPnl),
      avgPnl: safeNumber(hour.avgPnl),
      winRate: safeNumber(hour.winRate),
      trades: safeNumber(hour.trades),
    }));

    const bestHour = temporalPerformance.bestHour && safeNumber(temporalPerformance.bestHour.trades) > 0 ? {
      hour: safeNumber(temporalPerformance.bestHour.hour),
      totalPnl: safeNumber(temporalPerformance.bestHour.totalPnl),
      avgPnl: safeNumber(temporalPerformance.bestHour.avgPnl),
      winRate: safeNumber(temporalPerformance.bestHour.winRate),
      trades: safeNumber(temporalPerformance.bestHour.trades),
    } : null;

    const safeDurationBuckets = (temporalPerformance.durationBuckets ?? []).map(bucket => ({
      key: bucket.key,
      labelKey: bucket.labelKey,
      minHours: safeNumber(bucket.minHours),
      maxHours: bucket.maxHours === null ? null : safeNumber(bucket.maxHours),
      totalTrades: safeNumber(bucket.totalTrades),
      totalPnl: safeNumber(bucket.totalPnl),
      avgPnl: safeNumber(bucket.avgPnl),
      winRate: safeNumber(bucket.winRate),
    }));

    const bestDurationBucket = temporalPerformance.bestDurationBucket && safeNumber(temporalPerformance.bestDurationBucket.totalTrades) > 0 ? {
      key: temporalPerformance.bestDurationBucket.key,
      labelKey: temporalPerformance.bestDurationBucket.labelKey,
      minHours: safeNumber(temporalPerformance.bestDurationBucket.minHours),
      maxHours: temporalPerformance.bestDurationBucket.maxHours === null ? null : safeNumber(temporalPerformance.bestDurationBucket.maxHours),
      totalTrades: safeNumber(temporalPerformance.bestDurationBucket.totalTrades),
      totalPnl: safeNumber(temporalPerformance.bestDurationBucket.totalPnl),
      avgPnl: safeNumber(temporalPerformance.bestDurationBucket.avgPnl),
      winRate: safeNumber(temporalPerformance.bestDurationBucket.winRate),
    } : null;

    const safeDurationScatter = (temporalPerformance.durationScatter ?? []).map(point => ({
      tradeId: point.tradeId,
      durationHours: safeNumber(point.durationHours),
      netPnl: safeNumber(point.netPnl),
      openTime: point.openTime,
      closeTime: point.closeTime ?? null,
    }));

    const averageDurationHours = safeNumber(temporalPerformance.averageDurationHours);

    const bestWeekday = weekdayPerformance.reduce<(typeof weekdayPerformance)[number] | null>((best, current) => {
      if (!best) return current;
      if (current.avgPnl > best.avgPnl) return current;
      return best;
    }, null);

    // Monthly consistency score
    const monthlyConsistency = monthlyChart.length > 0 ? 
      monthlyChart.filter(m => m.totalPnl > 0).length / monthlyChart.length * 100 : 0;

    // Process playbook performance data
    const safePlaybookPerformance = playbookPerformance.map(p => ({
      playbookId: p.playbookId,
      playbookName: p.playbookName || t('playbooks.unknown'),
      totalTrades: safeNumber(p.totalTrades),
      totalPnl: safeNumber(p.totalPnl),
      avgPnl: safeNumber(p.avgPnl),
      winRate: safeNumber(p.winRate),
      complianceRate: safeNumber(p.complianceRate),
      wins: safeNumber(p.wins),
      losses: safeNumber(p.losses),
      breakeven: safeNumber(p.breakeven)
    })).sort((a, b) => b.totalPnl - a.totalPnl);
    
    // Compliance vs Non-Compliance chart data
    const complianceChart = [
      {
        name: t('playbooks.compliance.compliant'),
        value: playbookCompliance.compliantTrades,
        avgPnl: playbookCompliance.avgCompliantPnl,
        color: '#10b981'
      },
      {
        name: t('playbooks.compliance.nonCompliant'),
        value: playbookCompliance.nonCompliantTrades,
        avgPnl: playbookCompliance.avgNonCompliantPnl,
        color: '#ef4444'
      }
    ].filter(item => item.value > 0);
    
    // Best and worst performing playbooks
    const bestPlaybook = safePlaybookPerformance[0] || null;
    const worstPlaybook = safePlaybookPerformance[safePlaybookPerformance.length - 1] || null;

    return {
      overview: {
        totalPnl,
        unrealizedPnl,
        totalTrades,
        winRate,
        avgTradeSize,
        totalVolume,
        profitFactor,
        expectancy,
        riskRewardRatio,
        sharpeRatio
      },
      risk: {
        maxProfit,
        maxDrawdown,
        avgWin,
        avgLoss,
        averageRisk
      },
      charts: {
        dailyChart,
        monthlyChart,
        winLossChart,
        weeklyPerformance,
        symbolPerformance: safeSymbolPerformance,
        tradeTypeData: tradeTypePerformance.map(tradeType => ({
          type: tradeType.type || t('charts.tradeTypes.unknown'),
          totalTrades: safeNumber(tradeType.totalTrades),
          totalPnl: safeNumber(tradeType.totalPnl),
          winRate: safeNumber(tradeType.winRate)
        })),
        statusData: statusDistribution.map(statusItem => ({
          status: statusItem.status || t('charts.tradeStatus.unknown'),
          count: safeNumber(statusItem.count),
          totalPnl: safeNumber(statusItem.totalPnl)
        })),
        complianceChart
      },
      playbooks: {
        performance: safePlaybookPerformance,
        compliance: playbookCompliance,
        mostUsed: mostUsedPlaybooks.map(p => ({
          playbookId: p.playbookId,
          playbookName: p.playbookName || t('playbooks.unknown'),
          usageCount: safeNumber(p.usageCount),
          successRate: safeNumber(p.successRate),
          avgPnl: safeNumber(p.avgPnl)
        })),
        bestPlaybook,
        worstPlaybook
      },
      emotional: {
        emotionsBefore: emotionalAnalysis.emotionsBefore.map(e => ({
          emotion: e.emotion,
          count: safeNumber(e.count),
          avgPnl: safeNumber(e.avgPnl),
          totalPnl: safeNumber(e.totalPnl),
          winRate: safeNumber(e.winRate)
        })),
        emotionsAfter: emotionalAnalysis.emotionsAfter.map(e => ({
          emotion: e.emotion,
          count: safeNumber(e.count),
          avgPnl: safeNumber(e.avgPnl),
          totalPnl: safeNumber(e.totalPnl),
          winRate: safeNumber(e.winRate)
        })),
        confidenceLevels: emotionalAnalysis.confidenceLevels.map(c => ({
          level: safeNumber(c.level),
          count: safeNumber(c.count),
          avgPnl: safeNumber(c.avgPnl),
          totalPnl: safeNumber(c.totalPnl),
          winRate: safeNumber(c.winRate)
        })),
        marketConditions: emotionalAnalysis.marketConditions.map(m => ({
          condition: m.condition,
          count: safeNumber(m.count),
          avgPnl: safeNumber(m.avgPnl),
          totalPnl: safeNumber(m.totalPnl),
          winRate: safeNumber(m.winRate)
        })),
        planningAnalysis: emotionalAnalysis.planningAnalysis.map(p => ({
          wasPlanned: p.wasPlanned,
          label: p.wasPlanned ? t('sections.emotional.planning.planned') : t('sections.emotional.planning.unplanned'),
          count: safeNumber(p.count),
          avgPnl: safeNumber(p.avgPnl),
          totalPnl: safeNumber(p.totalPnl),
          winRate: safeNumber(p.winRate)
        })),
        ruleFollowing: emotionalAnalysis.ruleFollowing.map(r => ({
          followedRules: r.followedRules,
          label: r.followedRules ? t('sections.emotional.rules.followed') : t('sections.emotional.rules.broken'),
          count: safeNumber(r.count),
          avgPnl: safeNumber(r.avgPnl),
          totalPnl: safeNumber(r.totalPnl),
          winRate: safeNumber(r.winRate)
        }))
      },
      insights: {
        bestDay,
        worstDay,
        monthlyConsistency
      },
      breakdown: {
        wins,
        losses,
        breakeven,
        totalTradesExecuted
      },
      advanced: {
        equityCurve,
        weekdayPerformance,
        streaks,
        duration: {
          buckets: safeDurationBuckets,
          scatter: safeDurationScatter,
          bestBucket: bestDurationBucket,
          averageDurationHours
        },
        hourly: {
          performance: safeHourlyPerformance,
          bestHour
        },
        bestWeekday
      }
    };
  }, [analyticsData, calculateSharpeRatio, t, preferences]);

  const performanceBadge = useMemo(() => {
    if (!analyticsMetrics) return null;
    return getPerformanceBadge(analyticsMetrics.overview.profitFactor, t);
  }, [analyticsMetrics, t]);

  const timeframeOptions = useMemo(
    () => [
      { value: '7d', label: t('filters.options.7d') },
      { value: '30d', label: t('filters.options.30d') },
      { value: '90d', label: t('filters.options.90d') },
      { value: '1y', label: t('filters.options.1y') },
      { value: 'all', label: t('filters.options.all') }
    ],
    [t]
  );

  const dailySeriesLabels = useMemo(
    () => ({
      totalPnl: t('charts.daily.series.totalPnl'),
      cumulative: t('charts.daily.series.cumulative'),
      totalTrades: t('charts.daily.series.trades')
    }),
    [t]
  );

  const monthlySeriesLabels = useMemo(
    () => ({
      totalPnl: t('charts.monthly.series.totalPnl'),
      winRate: t('charts.monthly.series.winRate')
    }),
    [t]
  );

  const weeklySeriesLabels = useMemo(
    () => ({
      pnl: t('charts.weekly.series.pnl')
    }),
    [t]
  );

  const psychologySummary = useMemo(() => {
    if (!analyticsMetrics) {
      return {
        planning: t('sections.emotional.summary.insufficient'),
        rules: t('sections.emotional.summary.insufficient'),
        confidence: t('sections.emotional.summary.noConfidence')
      };
    }

    const planned = analyticsMetrics.emotional.planningAnalysis.find(p => p.wasPlanned);
    const impulse = analyticsMetrics.emotional.planningAnalysis.find(p => !p.wasPlanned);
    const planningDifference = planned && impulse ? planned.avgPnl - impulse.avgPnl : null;

    const rulesFollowed = analyticsMetrics.emotional.ruleFollowing.find(r => r.followedRules);
    const rulesBroken = analyticsMetrics.emotional.ruleFollowing.find(r => !r.followedRules);
    const rulesDifference = rulesFollowed && rulesBroken ? Math.abs(rulesFollowed.avgPnl - rulesBroken.avgPnl) : null;

    const bestConfidence = analyticsMetrics.emotional.confidenceLevels.length > 0
      ? analyticsMetrics.emotional.confidenceLevels.reduce((best, current) =>
          current.avgPnl > best.avgPnl ? current : best
        )
      : null;

    return {
      planning:
        planningDifference !== null
          ? t('sections.emotional.summary.planning.comparison', {
              outcome: t(
                planningDifference >= 0
                  ? 'sections.emotional.summary.planning.better'
                  : 'sections.emotional.summary.planning.worse'
              )
            })
          : t('sections.emotional.summary.insufficient'),
      rules:
        rulesDifference !== null
          ? t('sections.emotional.summary.rules.difference', {
              value: formatCurrency(rulesDifference)
            })
          : t('sections.emotional.summary.insufficient'),
      confidence: bestConfidence
        ? t('sections.emotional.summary.confidence.best', { level: bestConfidence.level })
        : t('sections.emotional.summary.noConfidence')
    };
  }, [analyticsMetrics, t, formatCurrency]);

  const currentTimeframeLabel = useMemo(
    () => timeframeOptions.find(option => option.value === timeframe)?.label ?? timeframe,
    [timeframeOptions, timeframe]
  );

  const summaryMetricLabels = useMemo(
    () => ({
      totalPnl: t('summary.metrics.totalPnl'),
      totalTrades: t('summary.metrics.totalTrades'),
      winRate: t('summary.metrics.winRate'),
      profitFactor: t('summary.metrics.profitFactor'),
      expectancy: t('summary.metrics.expectancy'),
      riskReward: t('summary.metrics.riskReward')
    }),
    [t]
  );

  const advancedSnapshotMetrics = useMemo(() => {
    if (!analyticsMetrics) return [];

    const sharpe = safeNumber(analyticsMetrics.overview.sharpeRatio);
    const riskReward = safeNumber(analyticsMetrics.overview.riskRewardRatio);
    const profitFactorValue = safeNumber(analyticsMetrics.overview.profitFactor);
    const expectancyValue = safeNumber(analyticsMetrics.overview.expectancy);
    const avgWinValue = safeNumber(analyticsMetrics.risk.avgWin);
    const avgLossValue = safeNumber(analyticsMetrics.risk.avgLoss);
    const maxDrawdownValue = safeNumber(analyticsMetrics.risk.maxDrawdown);

    return [
      {
        key: 'sharpe',
        label: t('advanced.snapshot.metrics.sharpe'),
        description: t('advanced.snapshot.details.sharpe'),
        display: Number.isFinite(sharpe) ? sharpe.toFixed(2) : '0.00',
        tone: sharpe >= 1 ? 'positive' : 'neutral',
        icon: Gauge
      },
      {
        key: 'expectancy',
        label: t('advanced.snapshot.metrics.expectancy'),
        description: t('advanced.snapshot.details.expectancy'),
        display: formatCurrency(expectancyValue),
        tone: expectancyValue >= 0 ? 'positive' : 'negative',
        icon: TrendUp
      },
      {
        key: 'riskReward',
        label: t('advanced.snapshot.metrics.riskReward'),
        description: t('advanced.snapshot.details.riskReward'),
        display: Number.isFinite(riskReward) ? riskReward.toFixed(2) : '0.00',
        tone: riskReward >= 1 ? 'positive' : 'neutral',
        icon: Target
      },
      {
        key: 'profitFactor',
        label: t('advanced.snapshot.metrics.profitFactor'),
        description: t('advanced.snapshot.details.profitFactor'),
        display: Number.isFinite(profitFactorValue) ? profitFactorValue.toFixed(2) : '0.00',
        tone: profitFactorValue >= 1.3 ? 'positive' : profitFactorValue >= 1 ? 'neutral' : 'negative',
        icon: BarChart3
      },
      {
        key: 'avgWin',
        label: t('advanced.snapshot.metrics.avgWin'),
        description: t('advanced.snapshot.details.avgWin'),
        display: formatCurrency(avgWinValue),
        tone: avgWinValue >= 0 ? 'positive' : 'neutral',
        icon: ArrowUpRight
      },
      {
        key: 'avgLoss',
        label: t('advanced.snapshot.metrics.avgLoss'),
        description: t('advanced.snapshot.details.avgLoss'),
        display: formatCurrency(avgLossValue),
        tone: avgLossValue < 0 ? 'negative' : 'neutral',
        icon: ArrowDownRight
      },
      {
        key: 'maxDrawdown',
        label: t('advanced.snapshot.metrics.maxDrawdown'),
        description: t('advanced.snapshot.details.maxDrawdown'),
        display: formatCurrency(maxDrawdownValue),
        tone: maxDrawdownValue < 0 ? 'negative' : 'neutral',
        icon: Shield
      }
    ];
  }, [analyticsMetrics, formatCurrency, t]);

  const durationAnalytics = useMemo(() => {
    const duration = analyticsMetrics?.advanced?.duration;
    return {
      scatter: duration?.scatter ?? [],
      buckets: duration?.buckets ?? [],
      bestBucket: duration?.bestBucket ?? null,
      averageDurationHours: duration?.averageDurationHours ?? 0,
    };
  }, [analyticsMetrics]);

  const durationScatterData = durationAnalytics.scatter;
  const durationBucketData = durationAnalytics.buckets;
  const bestDurationBucket = durationAnalytics.bestBucket;
  const averageDurationHours = durationAnalytics.averageDurationHours;

  const hourlyAnalytics = useMemo(() => {
    const hourly = analyticsMetrics?.advanced?.hourly;
    return {
      performance: hourly?.performance ?? [],
      bestHour: hourly?.bestHour ?? null,
    };
  }, [analyticsMetrics]);

  const hourlyPerformanceData = hourlyAnalytics.performance;
  const bestHour = hourlyAnalytics.bestHour;

  const bestWeekday = analyticsMetrics?.advanced?.bestWeekday ?? null;

  const formatHourLabel = useCallback((hour: number) => {
    const clampedHour = Math.max(0, Math.min(23, Math.round(hour)));
    const date = new Date(Date.UTC(2020, 0, 1, clampedHour, 0, 0));
    try {
      return new Intl.DateTimeFormat(locale, {
        hour: 'numeric',
        timeZone: preferences.timezone,
        hour12: preferences.timeFormat !== '24h',
      }).format(date);
    } catch (error) {
      console.error('formatHourLabel error', error);
      return `${clampedHour}:00`;
    }
  }, [locale, preferences.timezone, preferences.timeFormat]);

  const formatDurationValue = useCallback((hours: number) => {
    if (!Number.isFinite(hours) || hours <= 0) {
      return t('advanced.noData');
    }

    const totalMinutes = Math.round(hours * 60);
    const days = Math.floor(totalMinutes / 1440);
    const hoursPart = Math.floor((totalMinutes % 1440) / 60);
    const minutesPart = totalMinutes % 60;

    const parts: string[] = [];
    if (days) {
      parts.push(t('advanced.bestWindows.duration.days', { value: days }));
    }
    if (hoursPart) {
      parts.push(t('advanced.bestWindows.duration.hours', { value: hoursPart }));
    }
    if (!days && minutesPart) {
      parts.push(t('advanced.bestWindows.duration.minutes', { value: minutesPart }));
    }

    return parts.length ? parts.join(' ') : t('advanced.bestWindows.duration.minutes', { value: 0 });
  }, [t]);

  const formatDurationRange = useCallback((bucket: { minHours: number; maxHours: number | null }) => {
    const minLabel = formatDurationValue(bucket.minHours);
    if (bucket.maxHours === null) {
      return t('advanced.durationBuckets.range.from', { min: minLabel });
    }
    const maxLabel = formatDurationValue(bucket.maxHours);
    if (bucket.minHours === 0) {
      return t('advanced.durationBuckets.range.until', { max: maxLabel });
    }
    return t('advanced.durationBuckets.range.between', { min: minLabel, max: maxLabel });
  }, [formatDurationValue, t]);

  const durationBucketChartData = useMemo(() =>
    durationBucketData.map(bucket => ({
      ...bucket,
      label: t(`advanced.durationBuckets.labels.${bucket.labelKey}`),
    })),
  [durationBucketData, t]);

  const hasDurationBucketData = durationBucketChartData.length > 0;

  const totalDurationTrades = useMemo(
    () => durationBucketData.reduce((sum, bucket) => sum + bucket.totalTrades, 0),
    [durationBucketData]
  );

  const durationScatterChartData = useMemo(() =>
    durationScatterData
      .map(point => ({
        ...point,
        color: point.netPnl >= 0 ? '#22c55e' : '#ef4444',
        durationLabel: formatDurationValue(point.durationHours),
      }))
      .sort((a, b) => a.durationHours - b.durationHours),
  [durationScatterData, formatDurationValue]);

  const hasDurationScatterData = durationScatterChartData.length > 0;

  const hourlyPerformanceChartData = useMemo(() =>
    hourlyPerformanceData
      .filter(item => item.trades > 0)
      .sort((a, b) => a.hour - b.hour)
      .map(item => ({
        ...item,
        label: formatHourLabel(item.hour),
        color: item.avgPnl >= 0 ? '#22c55e' : '#ef4444',
      })),
  [hourlyPerformanceData, formatHourLabel]);

  const hasHourlyPerformanceData = hourlyPerformanceChartData.length > 0;

  const bestHourLabel = bestHour ? formatHourLabel(bestHour.hour) : null;
  const bestDurationLabel = bestDurationBucket ? formatDurationRange(bestDurationBucket) : null;
  const averageDurationLabel = averageDurationHours > 0 ? formatDurationValue(averageDurationHours) : null;
  const bestWeekdayLabel = bestWeekday ? bestWeekday.label : null;

  const symbolEfficiencyData = useMemo(() => {
    if (!analyticsMetrics) return [];

    return analyticsMetrics.charts.symbolPerformance
      .filter(symbol => symbol.totalTrades > 0)
      .slice(0, 15)
      .map(symbol => ({
        symbol: symbol.symbol,
        winRate: safeNumber(symbol.winRate),
        avgPnl: safeNumber(symbol.avgPnl),
        totalTrades: safeNumber(symbol.totalTrades),
        totalPnl: safeNumber(symbol.totalPnl)
      }));
  }, [analyticsMetrics]);

  const tradeTypeRadarData = useMemo(() => {
    if (!analyticsMetrics) return [];

    const base = analyticsMetrics.charts.tradeTypeData.map(item => ({
      type: item.type,
      totalPnl: safeNumber(item.totalPnl),
      winRate: safeNumber(item.winRate)
    }));

    const maxAbsPnl = base.reduce((max, item) => Math.max(max, Math.abs(item.totalPnl)), 0);

    return base.map(item => ({
      type: item.type,
      pnlScore: maxAbsPnl > 0 ? Math.round((item.totalPnl / maxAbsPnl) * 100) : 0,
      winRate: Math.max(0, Math.min(100, item.winRate)),
      rawPnl: item.totalPnl
    }));
  }, [analyticsMetrics]);

  const hasSymbolEfficiencyData = symbolEfficiencyData.length > 0;
  const hasTradeTypeData = tradeTypeRadarData.length > 0;
  const equityTrendData = analyticsMetrics?.advanced?.equityCurve ?? [];
  const weekdayPerformanceData = analyticsMetrics?.advanced?.weekdayPerformance ?? [];
  const streakSummary = analyticsMetrics?.advanced?.streaks;
  const hasEquityTrendData = equityTrendData.length > 0;
  const hasWeekdayPerformanceData = weekdayPerformanceData.length > 0;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">{t('authRequired.title')}</h2>
          <p className="text-muted-foreground">{t('authRequired.description')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('header.title')}</h1>
          <p className="text-muted-foreground mt-2">
            {activePortfolio
              ? t.rich('header.activeDescription', {
                  portfolio: activePortfolio.name,
                  bold: chunks => <span className="font-semibold">{chunks}</span>
                })
              : t('header.emptyDescription')}
          </p>
        </div>

        <div className="flex items-center space-x-4">
          {/* Active Portfolio Info */}
          {activePortfolio && (
            <div className="flex items-center space-x-2 px-3 py-2 bg-blue-50 dark:bg-blue-950 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm font-medium">
                {activePortfolio.name}
              </span>
              <span className="text-xs text-muted-foreground">
                ({activePortfolio.accountType})
              </span>
            </div>
          )}

          <Select value={timeframe} onValueChange={setTimeframe}>
            <SelectTrigger className="w-32" aria-label={t('filters.timeframeAria')}>
              <SelectValue placeholder={t('filters.placeholder')} />
            </SelectTrigger>
            <SelectContent>
              {timeframeOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button 
            onClick={loadAnalytics} 
            disabled={loading}
            size="sm"
            variant="outline"
            aria-label={t('filters.refreshAria')}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="sr-only">{t('filters.refreshAria')}</span>
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-3">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* No Portfolio Selected State */}
      {!activePortfolio && (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Target className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{t('states.noPortfolio.title')}</h3>
            <p className="text-muted-foreground mb-4">
              {t('states.noPortfolio.description')}
            </p>
          </div>
        </div>
      )}

      {/* Analytics Content - Single Scrollable Page */}
      {analyticsMetrics && !loading && activePortfolio && (
        <div className="space-y-8">
          {/* Key Performance Indicators */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('overviewCards.totalPnl.title')}</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`flex items-center space-x-2 ${getTrendColor(analyticsMetrics.overview.totalPnl)}`}>
                  {getTrendIcon(analyticsMetrics.overview.totalPnl)}
                  <div className="text-2xl font-bold">
                    {formatCurrency(analyticsMetrics.overview.totalPnl)}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {t('overviewCards.totalPnl.unrealized', {
                    value: formatCurrency(analyticsMetrics.overview.unrealizedPnl)
                  })}
                </p>
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-blue-500 to-blue-600"></div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('overviewCards.winRate.title')}</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatWinRate(analyticsMetrics.overview.winRate)}
                </div>
                <div className="mt-2">
                  <Progress value={analyticsMetrics.overview.winRate} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>{t('overviewCards.winRate.winsLabel', {
                      value: formatNumber(analyticsMetrics.breakdown.wins)
                    })}</span>
                    <span>{t('overviewCards.winRate.lossesLabel', {
                      value: formatNumber(analyticsMetrics.breakdown.losses)
                    })}</span>
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-green-500 to-green-600"></div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('overviewCards.totalTrades.title')}</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatNumber(analyticsMetrics.overview.totalTrades)}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {t('overviewCards.totalTrades.avgSize', {
                    value: formatCurrency(analyticsMetrics.overview.avgTradeSize)
                  })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('overviewCards.totalTrades.volume', {
                    value: formatCurrency(analyticsMetrics.overview.totalVolume)
                  })}
                </p>
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-purple-500 to-purple-600"></div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('overviewCards.profitFactor.title')}</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  <div className={`text-2xl font-bold ${getTrendColor(analyticsMetrics.overview.profitFactor - 1)}`}>
                    {analyticsMetrics.overview.profitFactor.toFixed(2)}
                  </div>
                  {performanceBadge && (
                    <Badge className={performanceBadge.class}>
                      {performanceBadge.label}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {t('overviewCards.profitFactor.riskReward', {
                    ratio: analyticsMetrics.overview.riskRewardRatio.toFixed(2)
                  })}
                </p>
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-orange-500 to-orange-600"></div>
              </CardContent>
            </Card>
          </div>

          {/* Daily P&L Performance Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                {t('charts.daily.title')}
              </CardTitle>
              <CardDescription>{t('charts.daily.description')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={analyticsMetrics.charts.dailyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#666" fontSize={12} />
                  <Tooltip 
                    formatter={(value, _name, entry) => {
                      if (entry?.dataKey === 'totalTrades') {
                        return [formatNumber(value), dailySeriesLabels.totalTrades];
                      }
                      const label = entry?.dataKey && dailySeriesLabels[entry.dataKey as keyof typeof dailySeriesLabels]
                        ? dailySeriesLabels[entry.dataKey as keyof typeof dailySeriesLabels]
                        : '';
                      return [formatCurrency(value), label];
                    }}
                    contentStyle={{ backgroundColor: 'white', border: '1px solid #ccc', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="totalPnl" fill="#3b82f6" fillOpacity={0.6} name={dailySeriesLabels.totalPnl} />
                  <Line yAxisId="left" type="monotone" dataKey="cumulative" stroke="#10b981" strokeWidth={3} name={dailySeriesLabels.cumulative} />
                  <Line yAxisId="right" type="monotone" dataKey="totalTrades" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" name={dailySeriesLabels.totalTrades} />
                  <ReferenceLine yAxisId="left" y={0} stroke="#ef4444" strokeDasharray="2 2" />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Monthly Performance Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {t('charts.monthly.title')}
              </CardTitle>
              <CardDescription>{t('charts.monthly.description')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <ComposedChart data={analyticsMetrics.charts.monthlyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#666" fontSize={12} />
                  <Tooltip 
                    formatter={(value, _name, entry) => {
                      if (entry?.dataKey === 'winRate') {
                        return [formatWinRate(value), monthlySeriesLabels.winRate];
                      }
                      return [formatCurrency(value), monthlySeriesLabels.totalPnl];
                    }}
                    contentStyle={{ backgroundColor: 'white', border: '1px solid #ccc', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="totalPnl" fill="#8b5cf6" name={monthlySeriesLabels.totalPnl} />
                  <Area yAxisId="right" type="monotone" dataKey="winRate" stroke="#ef4444" fill="#ef444440" name={monthlySeriesLabels.winRate} />
                  <ReferenceLine yAxisId="left" y={0} stroke="#ef4444" strokeDasharray="2 2" />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Weekly Performance */}
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  {t('charts.weekly.title')}
                </CardTitle>
                <CardDescription>{t('charts.weekly.description')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analyticsMetrics.charts.weeklyPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="week" stroke="#666" fontSize={12} />
                    <YAxis stroke="#666" fontSize={12} />
                    <Tooltip formatter={value => [formatCurrency(value), weeklySeriesLabels.pnl]} />
                    <Bar dataKey="pnl" fill="#06b6d4" name={weeklySeriesLabels.pnl} />
                    <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="2 2" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Best Performing Symbols (Top 10) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                {t('sections.symbolPerformance.title')}
              </CardTitle>
              <CardDescription>{t('sections.symbolPerformance.description')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analyticsMetrics.charts.symbolPerformance.slice(0, 10).map((symbol, index) => (
                  <div key={symbol.symbol} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-lg hover:shadow-md transition-all duration-200">
                    <div className="flex items-center space-x-4">
                      <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold text-white ${
                        index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                        index === 1 ? 'bg-gradient-to-r from-gray-400 to-gray-600' :
                        index === 2 ? 'bg-gradient-to-r from-orange-400 to-orange-600' :
                        'bg-gradient-to-r from-blue-400 to-blue-600'
                      }`}>
                        {index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${index + 1}`}
                      </div>
                      <div>
                        <div className="font-bold text-lg text-gray-900 dark:text-white">{symbol.symbol}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {t('sections.symbolPerformance.metrics', {
                            trades: formatNumber(symbol.totalTrades),
                            winRate: formatWinRate(symbol.winRate)
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-xl font-bold ${
                        symbol.totalPnl >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(symbol.totalPnl)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {t('sections.symbolPerformance.average', {
                          value: formatCurrency(symbol.avgPnl)
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Trading Insights & Performance Cards */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900 dark:to-green-800 border-green-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800 dark:text-green-200">
                  <Star className="h-5 w-5" />
                  {t('sections.insights.bestDay.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(analyticsMetrics.insights.bestDay.totalPnl)}
                </div>
                <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                  {analyticsMetrics.insights.bestDay.date}
                </p>
                <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                  {t('sections.insights.bestDay.trades', {
                    value: formatNumber(analyticsMetrics.insights.bestDay.totalTrades)
                  })}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900 dark:to-red-800 border-red-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-800 dark:text-red-200">
                  <TrendingDown className="h-5 w-5" />
                  {t('sections.insights.worstDay.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {formatCurrency(analyticsMetrics.insights.worstDay.totalPnl)}
                </div>
                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                  {analyticsMetrics.insights.worstDay.date}
                </p>
                <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                  {t('sections.insights.worstDay.trades', {
                    value: formatNumber(analyticsMetrics.insights.worstDay.totalTrades)
                  })}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900 dark:to-blue-800 border-blue-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
                  <Percent className="h-5 w-5" />
                  {t('sections.insights.consistency.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {analyticsMetrics.insights.monthlyConsistency.toFixed(1)}%
                </div>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  {t('sections.insights.consistency.subtitle')}
                </p>
                <div className="mt-2">
                  <Progress value={analyticsMetrics.insights.monthlyConsistency} className="h-2" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Win/Loss Analysis & Risk Summary */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="h-5 w-5" />
                  {t('charts.winLoss.title')}
                </CardTitle>
                <CardDescription>{t('charts.winLoss.description')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      dataKey="value"
                      data={analyticsMetrics.charts.winLossChart}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={40}
                      label={({ name, value, percent }) => t('charts.winLoss.sliceLabel', {
                        label: typeof name === 'string' ? name : String(name ?? ''),
                        value: formatNumber(value),
                        percent: (Number(percent) * 100).toFixed(1)
                      })}
                    >
                      {analyticsMetrics.charts.winLossChart.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [formatNumber(value), t('charts.winLoss.tooltip.trades')]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  {t('sections.risk.title')}
                </CardTitle>
                <CardDescription>{t('sections.risk.description')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <div className="text-xl font-bold text-green-600">{formatCurrency(analyticsMetrics.risk.maxProfit)}</div>
                      <div className="text-xs text-green-700 dark:text-green-400">{t('sections.risk.bestTrade')}</div>
                    </div>
                    <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                      <div className="text-xl font-bold text-red-600">{formatCurrency(analyticsMetrics.risk.maxDrawdown)}</div>
                      <div className="text-xs text-red-700 dark:text-red-400">{t('sections.risk.maxDrawdown')}</div>
                    </div>
                  </div>
                  <div className="space-y-2 pt-2 border-t">
                    <div className="flex justify-between">
                      <span>{t('sections.risk.averageWin')}</span>
                      <span className="font-semibold text-green-600">{formatCurrency(analyticsMetrics.risk.avgWin)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('sections.risk.averageLoss')}</span>
                      <span className="font-semibold text-red-600">{formatCurrency(analyticsMetrics.risk.avgLoss)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('sections.risk.riskReward')}</span>
                      <span className="font-semibold">{t('sections.risk.riskRewardValue', {
                        ratio: analyticsMetrics.overview.riskRewardRatio.toFixed(2)
                      })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('sections.risk.expectancy')}</span>
                      <span className={`font-semibold ${getTrendColor(analyticsMetrics.overview.expectancy)}`}>
                        {formatCurrency(analyticsMetrics.overview.expectancy)}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Playbook Analytics Section */}
          {analyticsMetrics.playbooks.performance.length > 0 && (
            <>
              <div className="border-t pt-8">
                <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2 mb-6">
                  <BookOpen className="h-6 w-6" />
                  {t('sections.playbooks.title')}
                </h2>
              </div>

              {/* Playbook Performance Overview */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900 dark:to-indigo-800 border-blue-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
                      <BookOpen className="h-5 w-5" />
                      {t('sections.playbooks.active.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                      {analyticsMetrics.playbooks.performance.length}
                    </div>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      {t('sections.playbooks.active.subtitle')}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900 dark:to-emerald-800 border-green-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-green-800 dark:text-green-200">
                      <CheckCircle className="h-5 w-5" />
                      {t('sections.playbooks.compliance.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                      {analyticsMetrics.playbooks.compliance.overallComplianceRate.toFixed(1)}%
                    </div>
                    <div className="mt-2">
                      <Progress value={analyticsMetrics.playbooks.compliance.overallComplianceRate} className="h-2" />
                    </div>
                    <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                      {t('sections.playbooks.compliance.progress', {
                        compliant: formatNumber(analyticsMetrics.playbooks.compliance.compliantTrades),
                        total: formatNumber(analyticsMetrics.playbooks.compliance.totalTradesWithPlaybooks)
                      })}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-50 to-violet-100 dark:from-purple-900 dark:to-violet-800 border-purple-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-purple-800 dark:text-purple-200">
                      <Star className="h-5 w-5" />
                      {t('sections.playbooks.best.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-purple-600 dark:text-purple-400 mb-1">
                      {analyticsMetrics.playbooks.bestPlaybook?.playbookName || t('insights.noData')}
                    </div>
                    <div className={`text-xl font-bold ${getTrendColor(analyticsMetrics.playbooks.bestPlaybook?.totalPnl || 0)}`}>
                      {analyticsMetrics.playbooks.bestPlaybook ? formatCurrency(analyticsMetrics.playbooks.bestPlaybook.totalPnl) : t('commonLabels.notAvailable')}
                    </div>
                    <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                      {analyticsMetrics.playbooks.bestPlaybook
                        ? t('sections.playbooks.best.winRate', {
                            value: formatWinRate(analyticsMetrics.playbooks.bestPlaybook.winRate)
                          })
                        : t('sections.playbooks.best.winRate', { value: '0%' })}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-900 dark:to-amber-800 border-orange-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-orange-800 dark:text-orange-200">
                      <Users className="h-5 w-5" />
                      {t('sections.playbooks.mostUsed.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-orange-600 dark:text-orange-400 mb-1">
                      {analyticsMetrics.playbooks.mostUsed[0]?.playbookName || t('insights.noData')}
                    </div>
                    <div className="text-xl font-bold text-orange-600">
                      {analyticsMetrics.playbooks.mostUsed[0]
                        ? t('sections.playbooks.mostUsed.trades', {
                            value: formatNumber(analyticsMetrics.playbooks.mostUsed[0].usageCount)
                          })
                        : t('sections.playbooks.mostUsed.trades', { value: '0' })}
                    </div>
                    <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                      {analyticsMetrics.playbooks.mostUsed[0]
                        ? t('sections.playbooks.mostUsed.success', {
                            value: formatWinRate(analyticsMetrics.playbooks.mostUsed[0].successRate)
                          })
                        : t('sections.playbooks.mostUsed.success', { value: '0%' })}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Compliance Analysis & Top Performing Playbooks */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5" />
                      {t('sections.playbooks.complianceAnalysis.title')}
                    </CardTitle>
                    <CardDescription>{t('sections.playbooks.complianceAnalysis.description')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">
                            {formatCurrency(analyticsMetrics.playbooks.compliance.avgCompliantPnl)}
                          </div>
                          <div className="text-sm text-green-700 dark:text-green-400">{t('sections.playbooks.complianceAnalysis.avgCompliant')}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {t('sections.playbooks.complianceAnalysis.trades', {
                              value: formatNumber(analyticsMetrics.playbooks.compliance.compliantTrades)
                            })}
                          </div>
                        </div>
                        <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-red-600">
                            {formatCurrency(analyticsMetrics.playbooks.compliance.avgNonCompliantPnl)}
                          </div>
                          <div className="text-sm text-red-700 dark:text-red-400">{t('sections.playbooks.complianceAnalysis.avgNonCompliant')}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {t('sections.playbooks.complianceAnalysis.trades', {
                              value: formatNumber(analyticsMetrics.playbooks.compliance.nonCompliantTrades)
                            })}
                          </div>
                        </div>
                      </div>
                      
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie
                            dataKey="value"
                            data={analyticsMetrics.charts.complianceChart}
                            cx="50%"
                            cy="50%"
                            outerRadius={60}
                            innerRadius={30}
                            label={({ name, percent }) => t('sections.playbooks.complianceAnalysis.sliceLabel', {
                              label: typeof name === 'string' ? name : String(name ?? ''),
                              percent: (Number(percent) * 100).toFixed(1)
                            })}
                          >
                            {analyticsMetrics.charts.complianceChart.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => [formatNumber(value), t('sections.playbooks.complianceAnalysis.tooltipTrades')]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      {t('sections.playbooks.ranking.title')}
                    </CardTitle>
                    <CardDescription>{t('sections.playbooks.ranking.description')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={analyticsMetrics.playbooks.performance.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="playbookName" stroke="#666" fontSize={11} angle={-45} textAnchor="end" height={80} />
                        <YAxis stroke="#666" fontSize={12} />
                        <Tooltip 
                          formatter={(value) => [formatCurrency(value), t('sections.playbooks.ranking.tooltipValue')]}
                          labelFormatter={(label) => t('sections.playbooks.ranking.tooltipLabel', { label })}
                        />
                        <Bar dataKey="totalPnl" fill="#8b5cf6" />
                        <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="2 2" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Detailed Playbook Performance Table */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    {t('sections.playbooks.detail.title')}
                  </CardTitle>
                  <CardDescription>{t('sections.playbooks.detail.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analyticsMetrics.playbooks.performance.map((playbook, index) => (
                      <div 
                        key={playbook.playbookId} 
                        className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-lg hover:shadow-md transition-all duration-200 border-l-4"
                        style={{
                          borderLeftColor: playbook.totalPnl >= 0 ? '#10b981' : '#ef4444'
                        }}
                      >
                        <div className="flex items-center space-x-4">
                          <div className={`flex items-center justify-center w-12 h-12 rounded-full font-bold text-white ${
                            index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                            index === 1 ? 'bg-gradient-to-r from-gray-400 to-gray-600' :
                            index === 2 ? 'bg-gradient-to-r from-orange-400 to-orange-600' :
                            'bg-gradient-to-r from-blue-400 to-blue-600'
                          }`}>
                            {index < 3 ? ['🏆', '🥈', '🥉'][index] : `#${index + 1}`}
                          </div>
                          <div>
                            <div className="font-bold text-lg text-gray-900 dark:text-white">{playbook.playbookName}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400 space-x-4">
                              <span>{t('sections.playbooks.detail.trades', {
                                value: formatNumber(playbook.totalTrades)
                              })}</span>
                              <span>•</span>
                              <span>{t('sections.playbooks.detail.winRate', {
                                value: formatWinRate(playbook.winRate)
                              })}</span>
                              <span>•</span>
                              <span className={playbook.complianceRate >= 80 ? 'text-green-600' : playbook.complianceRate >= 60 ? 'text-yellow-600' : 'text-red-600'}>
                                {t('sections.playbooks.detail.compliance', {
                                  value: formatWinRate(playbook.complianceRate)
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-xl font-bold ${
                            playbook.totalPnl >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {formatCurrency(playbook.totalPnl)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {t('sections.playbooks.detail.average', {
                              value: formatCurrency(playbook.avgPnl)
                            })}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {t('sections.playbooks.detail.breakdown', {
                              wins: formatNumber(playbook.wins),
                              losses: formatNumber(playbook.losses),
                              breakeven: formatNumber(playbook.breakeven)
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Emotional Analysis Section */}
          {analyticsMetrics.emotional.emotionsBefore.length > 0 && (
            <>
              <div className="border-t pt-8">
                <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2 mb-6">
                  <Brain className="h-6 w-6" />
                  {t('sections.emotional.title')}
                </h2>
              </div>

              {/* Emotional Overview Cards */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-gradient-to-br from-pink-50 to-rose-100 dark:from-pink-900 dark:to-rose-800 border-pink-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-pink-800 dark:text-pink-200">
                      <Heart className="h-5 w-5" />
                      {t('sections.emotional.commonEmotion.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-pink-600 dark:text-pink-400 mb-1">
                      {analyticsMetrics.emotional.emotionsBefore[0]?.emotion || t('insights.noData')}
                    </div>
                    <div className="text-xl font-bold text-pink-600">
                      {analyticsMetrics.emotional.emotionsBefore[0]
                        ? t('sections.emotional.commonEmotion.trades', {
                            value: formatNumber(analyticsMetrics.emotional.emotionsBefore[0].count)
                          })
                        : t('sections.emotional.commonEmotion.trades', { value: '0' })}
                    </div>
                    <p className="text-xs text-pink-700 dark:text-pink-300 mt-1">
                      {analyticsMetrics.emotional.emotionsBefore[0]
                        ? t('sections.emotional.commonEmotion.average', {
                            value: formatCurrency(analyticsMetrics.emotional.emotionsBefore[0].avgPnl)
                          })
                        : t('sections.emotional.commonEmotion.average', { value: '$0' })}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900 dark:to-emerald-800 border-green-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-green-800 dark:text-green-200">
                      <CheckCircle className="h-5 w-5" />
                      {t('sections.emotional.planning.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {analyticsMetrics.emotional.planningAnalysis.map((analysis, index) => (
                        <div key={index} className="flex justify-between items-center">
                          <span className="text-sm">{analysis.label}:</span>
                          <div className="text-right">
                            <div className={`font-semibold ${getTrendColor(analysis.avgPnl)}`}>
                              {formatCurrency(analysis.avgPnl)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {t('sections.emotional.planning.trades', {
                                value: formatNumber(analysis.count)
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900 dark:to-indigo-800 border-blue-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
                      <Shield className="h-5 w-5" />
                      {t('sections.emotional.rules.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {analyticsMetrics.emotional.ruleFollowing.map((rule, index) => (
                        <div key={index} className="flex justify-between items-center">
                          <span className="text-sm">{rule.label}:</span>
                          <div className="text-right">
                            <div className={`font-semibold ${getTrendColor(rule.avgPnl)}`}>
                              {formatCurrency(rule.avgPnl)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {t('sections.emotional.rules.trades', {
                                value: formatNumber(rule.count)
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-50 to-violet-100 dark:from-purple-900 dark:to-violet-800 border-purple-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-purple-800 dark:text-purple-200">
                      <TrendUp className="h-5 w-5" />
                      {t('sections.emotional.bestMarket.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-purple-600 dark:text-purple-400 mb-1">
                      {analyticsMetrics.emotional.marketConditions[0]?.condition || t('insights.noData')}
                    </div>
                    <div className={`text-xl font-bold ${getTrendColor(analyticsMetrics.emotional.marketConditions[0]?.totalPnl || 0)}`}>
                      {analyticsMetrics.emotional.marketConditions[0]
                        ? formatCurrency(analyticsMetrics.emotional.marketConditions[0].totalPnl)
                        : '$0'}
                    </div>
                    <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                      {analyticsMetrics.emotional.marketConditions[0]
                        ? t('sections.emotional.bestMarket.trades', {
                            value: formatNumber(analyticsMetrics.emotional.marketConditions[0].count)
                          })
                        : t('sections.emotional.bestMarket.trades', { value: '0' })}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Emotional Analysis Charts */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Smile className="h-5 w-5" />
                      {t('sections.emotional.emotionsBefore.title')}
                    </CardTitle>
                    <CardDescription>{t('sections.emotional.emotionsBefore.description')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={analyticsMetrics.emotional.emotionsBefore.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="emotion" stroke="#666" fontSize={11} angle={-45} textAnchor="end" height={80} />
                        <YAxis stroke="#666" fontSize={12} />
                        <Tooltip 
                          formatter={(value, _name, entry) => {
                            if (entry?.dataKey === 'avgPnl') return [formatCurrency(value), t('sections.emotional.emotionsBefore.series.avgPnl')];
                            if (entry?.dataKey === 'winRate') return [formatWinRate(value), t('sections.emotional.emotionsBefore.series.winRate')];
                            return [formatNumber(value), t('sections.emotional.emotionsBefore.series.count')];
                          }}
                        />
                        <Legend />
                        <Bar dataKey="avgPnl" fill="#8b5cf6" name={t('sections.emotional.emotionsBefore.series.avgPnl')} />
                        <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="2 2" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      {t('sections.emotional.confidence.title')}
                    </CardTitle>
                    <CardDescription>{t('sections.emotional.confidence.description')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <ComposedChart data={analyticsMetrics.emotional.confidenceLevels}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="level" stroke="#666" />
                        <YAxis yAxisId="left" stroke="#666" />
                        <YAxis yAxisId="right" orientation="right" stroke="#666" />
                        <Tooltip 
                          formatter={(value, _name, entry) => {
                            if (entry?.dataKey === 'avgPnl') return [formatCurrency(value), t('sections.emotional.confidence.series.avgPnl')];
                            if (entry?.dataKey === 'winRate') return [formatWinRate(value), t('sections.emotional.confidence.series.winRate')];
                            return [formatNumber(value), t('sections.emotional.confidence.series.count')];
                          }}
                        />
                        <Legend />
                        <Bar yAxisId="left" dataKey="avgPnl" fill="#10b981" name={t('sections.emotional.confidence.series.avgPnl')} />
                        <Line yAxisId="right" type="monotone" dataKey="winRate" stroke="#3b82f6" strokeWidth={3} name={t('sections.emotional.confidence.series.winRate')} />
                        <ReferenceLine yAxisId="left" y={0} stroke="#ef4444" strokeDasharray="2 2" />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Market Conditions & Detailed Emotional Breakdown */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5" />
                      {t('sections.emotional.market.title')}
                    </CardTitle>
                    <CardDescription>{t('sections.emotional.market.description')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analyticsMetrics.emotional.marketConditions.map((condition) => (
                        <div key={condition.condition} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className={`w-3 h-3 rounded-full ${
                              condition.totalPnl >= 0 ? 'bg-green-500' : 'bg-red-500'
                            }`}></div>
                            <div>
                              <div className="font-semibold capitalize">{condition.condition}</div>
                              <div className="text-sm text-muted-foreground">
                                {t('sections.emotional.market.metrics', {
                                  trades: formatNumber(condition.count),
                                  winRate: formatWinRate(condition.winRate)
                                })}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-lg font-bold ${
                              condition.totalPnl >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {formatCurrency(condition.totalPnl)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {t('sections.emotional.market.average', {
                                value: formatCurrency(condition.avgPnl)
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Meh className="h-5 w-5" />
                      {t('sections.emotional.emotionsAfter.title')}
                    </CardTitle>
                    <CardDescription>{t('sections.emotional.emotionsAfter.description')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analyticsMetrics.emotional.emotionsAfter.slice(0, 6).map((emotion) => (
                        <div key={emotion.emotion} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className={`text-xl ${
                              emotion.emotion.toLowerCase().includes('happy') || emotion.emotion.toLowerCase().includes('confident') ? '😊' :
                              emotion.emotion.toLowerCase().includes('sad') || emotion.emotion.toLowerCase().includes('frustrated') ? '😔' :
                              emotion.emotion.toLowerCase().includes('angry') || emotion.emotion.toLowerCase().includes('mad') ? '😠' :
                              emotion.emotion.toLowerCase().includes('excited') ? '🤩' :
                              emotion.emotion.toLowerCase().includes('calm') || emotion.emotion.toLowerCase().includes('relaxed') ? '😌' :
                              '🤔'
                            }`}></div>
                            <div>
                              <div className="font-semibold capitalize">{emotion.emotion}</div>
                              <div className="text-sm text-muted-foreground">
                                {t('sections.emotional.emotionsAfter.occurrences', {
                                  value: formatNumber(emotion.count)
                                })}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-lg font-bold ${getTrendColor(emotion.avgPnl)}`}>
                              {formatCurrency(emotion.avgPnl)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {t('sections.emotional.emotionsAfter.winRate', {
                                value: formatWinRate(emotion.winRate)
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Psychology Insights Summary */}
              <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900 dark:to-purple-900 border-indigo-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-6 w-6" />
                    {t('sections.emotional.summary.title')}
                  </CardTitle>
                  <CardDescription>{t('sections.emotional.summary.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className="text-3xl mb-2">🎯</div>
                      <div className="font-semibold mb-2">{t('sections.emotional.summary.planning.title')}</div>
                      <div className="text-sm text-muted-foreground">
                        {psychologySummary.planning}
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-3xl mb-2">📏</div>
                      <div className="font-semibold mb-2">{t('sections.emotional.summary.rules.title')}</div>
                      <div className="text-sm text-muted-foreground">
                        {psychologySummary.rules}
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-3xl mb-2">💪</div>
                      <div className="font-semibold mb-2">{t('sections.emotional.summary.confidence.title')}</div>
                      <div className="text-sm text-muted-foreground">
                        {psychologySummary.confidence}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Advanced Analytics (Starter+) */}
          <div className="space-y-6">
            {showPlanSkeleton ? (
              <Card>
                <CardHeader>
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48 mt-2" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </CardContent>
              </Card>
            ) : canAccessAdvancedAnalytics ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Gauge className="h-5 w-5" />
                      {t('advanced.snapshot.title')}
                    </CardTitle>
                    <CardDescription>{t('advanced.snapshot.description')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {advancedSnapshotMetrics.map(metric => {
                        const Icon = metric.icon;
                        const toneClass = metric.tone === 'positive'
                          ? 'text-green-600 dark:text-green-400'
                          : metric.tone === 'negative'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-neutral-900 dark:text-neutral-50';

                        return (
                          <div
                            key={metric.key}
                            className="flex items-start gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-4 shadow-sm"
                          >
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/40">
                              <Icon className="h-5 w-5 text-blue-600 dark:text-blue-300" />
                            </div>
                            <div className="flex-1 space-y-1">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {metric.label}
                              </p>
                              <p className={`text-xl font-semibold leading-none ${toneClass}`}>
                                {metric.display}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {metric.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <ScatterChartIcon className="h-5 w-5" />
                        {t('advanced.symbolEfficiency.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.symbolEfficiency.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {hasSymbolEfficiencyData ? (
                        <ResponsiveContainer width="100%" height={320}>
                          <ScatterChart>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis
                              type="number"
                              dataKey="winRate"
                              name="winRate"
                              domain={[0, 100]}
                              tickFormatter={value => `${safeNumber(value).toFixed(0)}%`}
                            />
                            <YAxis
                              type="number"
                              dataKey="avgPnl"
                              name="avgPnl"
                              tickFormatter={value => formatCurrency(value)}
                            />
                            <ZAxis type="number" dataKey="totalTrades" range={[60, 220]} name="totalTrades" />
                            <Tooltip
                              cursor={{ strokeDasharray: '3 3' }}
                              formatter={(value, name, entry) => {
                                if (name === 'avgPnl') {
                                  return [formatCurrency(value), t('advanced.symbolEfficiency.tooltip.avgPnl')];
                                }
                                if (name === 'winRate') {
                                  return [`${safeNumber(value).toFixed(1)}%`, t('advanced.symbolEfficiency.tooltip.winRate')];
                                }
                                if (name === 'totalTrades') {
                                  return [formatNumber(value), t('advanced.symbolEfficiency.tooltip.trades')];
                                }
                                return [value, name];
                              }}
                              labelFormatter={(_label, payload) => payload?.[0]?.payload.symbol ?? ''}
                            />
                            <Legend />
                            <Scatter
                              name={t('advanced.symbolEfficiency.series')}
                              data={symbolEfficiencyData}
                              fill="#6366f1"
                              fillOpacity={0.75}
                            />
                          </ScatterChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">{t('advanced.noData')}</div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <RadarIcon className="h-5 w-5" />
                        {t('advanced.tradeTypeRadar.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.tradeTypeRadar.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {hasTradeTypeData ? (
                        <ResponsiveContainer width="100%" height={320}>
                          <RadarChart data={tradeTypeRadarData} outerRadius="80%">
                            <PolarGrid stroke="#e5e7eb" />
                            <PolarAngleAxis dataKey="type" tick={{ fill: '#6b7280', fontSize: 12 }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#9ca3af', fontSize: 10 }} />
                            <Tooltip
                              formatter={(value, name, entry) => {
                                if (name === 'winRate') {
                                  return [`${safeNumber(value).toFixed(1)}%`, t('advanced.tradeTypeRadar.axes.winRate')];
                                }
                                if (name === 'pnlScore') {
                                  return [formatCurrency(entry?.payload?.rawPnl ?? 0), t('advanced.tradeTypeRadar.axes.pnl')];
                                }
                                return [value, name];
                              }}
                            />
                            <Legend />
                            <Radar
                              name={t('advanced.tradeTypeRadar.series.pnl')}
                              dataKey="pnlScore"
                              stroke="#6366f1"
                              fill="#6366f1"
                              fillOpacity={0.2}
                            />
                            <Radar
                              name={t('advanced.tradeTypeRadar.series.winRate')}
                              dataKey="winRate"
                              stroke="#34d399"
                              fill="#34d399"
                              fillOpacity={0.15}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">{t('advanced.noData')}</div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <div className="grid gap-6 xl:grid-cols-3">
                  <Card className="xl:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Timer className="h-5 w-5" />
                        {t('advanced.durationScatter.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.durationScatter.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {hasDurationScatterData ? (
                        <ResponsiveContainer width="100%" height={320}>
                          <ScatterChart>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis
                              type="number"
                              dataKey="durationHours"
                              name="duration"
                              tickFormatter={value => formatDurationValue(Number(value))}
                              stroke="#666"
                              fontSize={12}
                            />
                            <YAxis
                              type="number"
                              dataKey="netPnl"
                              name="netPnl"
                              tickFormatter={value => formatCurrency(value)}
                              stroke="#666"
                              fontSize={12}
                            />
                            <Tooltip
                              cursor={{ strokeDasharray: '3 3' }}
                              formatter={(value: number, name: string) => {
                                if (name === 'netPnl') {
                                  return [formatCurrency(value), t('advanced.durationScatter.tooltip.pnl')];
                                }
                                if (name === 'durationHours') {
                                  return [formatDurationValue(Number(value)), t('advanced.durationScatter.tooltip.duration')];
                                }
                                return [value, name];
                              }}
                              labelFormatter={(_label, payload) => {
                                const duration = Array.isArray(payload) && payload[0]?.payload
                                  ? payload[0].payload.durationHours
                                  : 0;
                                return formatDurationValue(Number(duration));
                              }}
                            />
                            <Legend />
                            <Scatter
                              data={durationScatterChartData}
                              fill="#22c55e"
                              name={t('advanced.durationScatter.series')}
                            >
                              {durationScatterChartData.map((point, index) => (
                                <Cell key={`duration-point-${point.tradeId}-${index}`} fill={point.color} />
                              ))}
                            </Scatter>
                          </ScatterChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">
                          {t('advanced.noData')}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5" />
                        {t('advanced.durationBuckets.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.durationBuckets.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {hasDurationBucketData ? (
                        <ResponsiveContainer width="100%" height={320}>
                          <ComposedChart data={durationBucketChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="label" stroke="#666" fontSize={12} />
                            <YAxis
                              yAxisId="left"
                              stroke="#0f172a"
                              fontSize={12}
                              tickFormatter={value => formatCurrency(value)}
                            />
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              stroke="#2563eb"
                              domain={[0, 100]}
                              fontSize={12}
                              tickFormatter={value => `${safeNumber(value).toFixed(0)}%`}
                            />
                            <Tooltip
                              formatter={(value: number, name: string) => {
                                if (name === 'avgPnl') {
                                  return [formatCurrency(value), t('advanced.durationBuckets.series.avgPnl')];
                                }
                                if (name === 'winRate') {
                                  return [`${safeNumber(value).toFixed(1)}%`, t('advanced.durationBuckets.series.winRate')];
                                }
                                return [value, name];
                              }}
                              labelFormatter={(label, payload) => {
                                const trades = payload?.[0]?.payload?.totalTrades ?? 0;
                                return `${label as string} • ${t('advanced.durationBuckets.metrics.trades', { value: formatNumber(trades) })}`;
                              }}
                            />
                            <Legend />
                            <Bar yAxisId="left" dataKey="avgPnl" name={t('advanced.durationBuckets.series.avgPnl')}>
                              {durationBucketChartData.map((bucket, index) => (
                                <Cell
                                  key={`duration-bucket-${bucket.key}-${index}`}
                                  fill={bucket.avgPnl >= 0 ? '#22c55e' : '#ef4444'}
                                />
                              ))}
                            </Bar>
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="winRate"
                              stroke="#2563eb"
                              strokeWidth={2}
                              dot={false}
                              name={t('advanced.durationBuckets.series.winRate')}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">
                          {t('advanced.noData')}
                        </div>
                      )}

                      <div className="mt-4 space-y-2 text-sm">
                        {bestDurationBucket ? (
                          <div>
                            <p className="font-medium">
                              {t('advanced.durationBuckets.metrics.best', {
                                label: t(`advanced.durationBuckets.labels.${bestDurationBucket.labelKey}`)
                              })}
                            </p>
                            <p className="text-muted-foreground">
                              {t('advanced.durationBuckets.metrics.avgPnl', { value: formatCurrency(bestDurationBucket.avgPnl) })}
                            </p>
                            <p className="text-muted-foreground">
                              {t('advanced.durationBuckets.metrics.winRate', { value: bestDurationBucket.winRate.toFixed(1) })}
                            </p>
                            <p className="text-muted-foreground">
                              {t('advanced.durationBuckets.metrics.trades', { value: formatNumber(bestDurationBucket.totalTrades) })}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDurationRange(bestDurationBucket)}
                            </p>
                          </div>
                        ) : (
                          <p className="text-muted-foreground text-sm">
                            {t('advanced.bestWindows.items.fallback')}
                          </p>
                        )}
                        {averageDurationLabel && (
                          <p className="text-xs text-muted-foreground">
                            {t('advanced.durationBuckets.metrics.average', { value: averageDurationLabel })}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {t('advanced.durationBuckets.metrics.total', { value: formatNumber(totalDurationTrades) })}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid gap-6 xl:grid-cols-3">
                  <Card className="xl:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        {t('advanced.hourlyPerformance.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.hourlyPerformance.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {hasHourlyPerformanceData ? (
                        <ResponsiveContainer width="100%" height={320}>
                          <ComposedChart data={hourlyPerformanceChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="label" stroke="#666" fontSize={12} />
                            <YAxis
                              yAxisId="left"
                              stroke="#0f172a"
                              fontSize={12}
                              tickFormatter={value => formatCurrency(value)}
                            />
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              stroke="#2563eb"
                              domain={[0, 100]}
                              fontSize={12}
                              tickFormatter={value => `${safeNumber(value).toFixed(0)}%`}
                            />
                            <Tooltip
                              formatter={(value: number, name: string) => {
                                if (name === 'avgPnl') {
                                  return [formatCurrency(value), t('advanced.hourlyPerformance.series.avgPnl')];
                                }
                                if (name === 'winRate') {
                                  return [`${safeNumber(value).toFixed(1)}%`, t('advanced.hourlyPerformance.series.winRate')];
                                }
                                return [value, name];
                              }}
                              labelFormatter={(label, payload) => {
                                const trades = payload?.[0]?.payload?.trades ?? 0;
                                return `${label as string} • ${t('advanced.hourlyPerformance.tooltip.trades', { value: formatNumber(trades) })}`;
                              }}
                            />
                            <Legend />
                            <Bar yAxisId="left" dataKey="avgPnl" name={t('advanced.hourlyPerformance.series.avgPnl')}>
                              {hourlyPerformanceChartData.map((item, index) => (
                                <Cell key={`hour-${item.hour}-${index}`} fill={item.color} />
                              ))}
                            </Bar>
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="winRate"
                              stroke="#2563eb"
                              strokeWidth={2}
                              dot={false}
                              name={t('advanced.hourlyPerformance.series.winRate')}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">
                          {t('advanced.noData')}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5" />
                        {t('advanced.bestWindows.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.bestWindows.description')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          {t('advanced.bestWindows.items.bestHour')}
                        </p>
                        <p className="text-lg font-semibold">
                          {bestHourLabel ?? t('advanced.bestWindows.items.fallback')}
                        </p>
                        {bestHour ? (
                          <p className="text-xs text-muted-foreground">
                            {t('advanced.bestWindows.metrics.avgPnl', { value: formatCurrency(bestHour.avgPnl) })}
                            {' • '}
                            {t('advanced.bestWindows.metrics.winRate', { value: bestHour.winRate.toFixed(1) })}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          {t('advanced.bestWindows.items.bestDay')}
                        </p>
                        <p className="text-lg font-semibold">
                          {bestWeekdayLabel ?? t('advanced.bestWindows.items.fallback')}
                        </p>
                        {bestWeekday ? (
                          <p className="text-xs text-muted-foreground">
                            {t('advanced.bestWindows.metrics.avgPnl', { value: formatCurrency(bestWeekday.avgPnl) })}
                            {' • '}
                            {t('advanced.bestWindows.metrics.winRate', { value: bestWeekday.winRate.toFixed(1) })}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          {t('advanced.bestWindows.items.bestDuration')}
                        </p>
                        <p className="text-lg font-semibold">
                          {bestDurationLabel ?? t('advanced.bestWindows.items.fallback')}
                        </p>
                        {bestDurationBucket ? (
                          <p className="text-xs text-muted-foreground">
                            {t('advanced.bestWindows.metrics.avgPnl', { value: formatCurrency(bestDurationBucket.avgPnl) })}
                            {' • '}
                            {t('advanced.bestWindows.metrics.winRate', { value: bestDurationBucket.winRate.toFixed(1) })}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          {t('advanced.bestWindows.items.avgDuration')}
                        </p>
                        <p className="text-lg font-semibold">
                          {averageDurationLabel ?? t('advanced.bestWindows.items.fallback')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t('advanced.bestWindows.metrics.trades', { value: formatNumber(totalDurationTrades) })}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid gap-6 xl:grid-cols-3">
                  <Card className="xl:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        {t('advanced.equityTrend.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.equityTrend.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {hasEquityTrendData ? (
                        <ResponsiveContainer width="100%" height={320}>
                          <ComposedChart data={equityTrendData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="date" stroke="#666" fontSize={12} />
                            <YAxis yAxisId="left" stroke="#4338ca" fontSize={12} />
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              stroke="#f97316"
                              domain={[dataMin => (typeof dataMin === 'number' ? dataMin : 'auto'), 0]}
                              fontSize={12}
                            />
                            <Tooltip
                              formatter={(value, name, entry) => {
                                if (entry?.dataKey === 'cumulative') {
                                  return [formatCurrency(value), t('advanced.equityTrend.series.cumulative')];
                                }
                                if (entry?.dataKey === 'rollingAvg') {
                                  return [formatCurrency(value), t('advanced.equityTrend.series.rolling')];
                                }
                                if (entry?.dataKey === 'drawdown') {
                                  return [formatCurrency(value), t('advanced.equityTrend.series.drawdown')];
                                }
                                return [value, name];
                              }}
                            />
                            <Legend />
                            <Line
                              yAxisId="left"
                              type="monotone"
                              dataKey="cumulative"
                              stroke="#4338ca"
                              strokeWidth={3}
                              dot={false}
                              name={t('advanced.equityTrend.series.cumulative')}
                            />
                            <Line
                              yAxisId="left"
                              type="monotone"
                              dataKey="rollingAvg"
                              stroke="#22c55e"
                              strokeDasharray="5 5"
                              strokeWidth={2}
                              dot={false}
                              name={t('advanced.equityTrend.series.rolling')}
                            />
                            <Area
                              yAxisId="right"
                              type="monotone"
                              dataKey="drawdown"
                              stroke="#f97316"
                              fill="#f97316"
                              fillOpacity={0.15}
                              name={t('advanced.equityTrend.series.drawdown')}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">{t('advanced.noData')}</div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        {t('advanced.weekdayPerformance.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.weekdayPerformance.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {hasWeekdayPerformanceData ? (
                        <ResponsiveContainer width="100%" height={320}>
                          <ComposedChart data={weekdayPerformanceData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="label" stroke="#666" fontSize={12} />
                            <YAxis
                              yAxisId="left"
                              stroke="#0f172a"
                              fontSize={12}
                              tickFormatter={value => formatCurrency(value)}
                            />
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              stroke="#15803d"
                              domain={[0, 100]}
                              fontSize={12}
                              tickFormatter={value => `${safeNumber(value).toFixed(0)}%`}
                            />
                            <Tooltip
                              formatter={(value, name, entry) => {
                                if (entry?.dataKey === 'avgPnl') {
                                  return [formatCurrency(value), t('advanced.weekdayPerformance.series.avgPnl')];
                                }
                                if (entry?.dataKey === 'winRate') {
                                  return [`${safeNumber(value).toFixed(1)}%`, t('advanced.weekdayPerformance.series.winRate')];
                                }
                                if (entry?.dataKey === 'trades') {
                                  return [formatNumber(value), t('advanced.weekdayPerformance.series.trades')];
                                }
                                return [value, name];
                              }}
                            />
                            <Legend />
                            <Bar
                              yAxisId="left"
                              dataKey="avgPnl"
                              fill="#0ea5e9"
                              name={t('advanced.weekdayPerformance.series.avgPnl')}
                            />
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="winRate"
                              stroke="#22c55e"
                              strokeWidth={2}
                              dot={false}
                              name={t('advanced.weekdayPerformance.series.winRate')}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">{t('advanced.noData')}</div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5" />
                        {t('advanced.streaks.title')}
                      </CardTitle>
                      <CardDescription>{t('advanced.streaks.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {streakSummary ? (
                        <div className="space-y-4">
                          <div>
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">{t('advanced.streaks.metrics.bestWinningStreak')}</p>
                            <p className="text-lg font-semibold text-green-600">
                              {streakSummary.bestWinningStreak > 0
                                ? t('advanced.streaks.days', { value: streakSummary.bestWinningStreak })
                                : t('advanced.noData')}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">{t('advanced.streaks.metrics.worstLosingStreak')}</p>
                            <p className="text-lg font-semibold text-red-600">
                              {streakSummary.worstLosingStreak > 0
                                ? t('advanced.streaks.days', { value: streakSummary.worstLosingStreak })
                                : t('advanced.noData')}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">{t('advanced.streaks.metrics.maxDrawdown')}</p>
                            <p className="text-lg font-semibold text-red-500">
                              {formatCurrency(streakSummary.maxDrawdown)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">{t('advanced.streaks.metrics.longestDrawdownSpan')}</p>
                            <p className="text-lg font-semibold">
                              {streakSummary.longestDrawdownSpan > 0
                                ? t('advanced.streaks.days', { value: streakSummary.longestDrawdownSpan })
                                : t('advanced.noData')}
                            </p>
                          </div>
                          <p className="text-xs text-muted-foreground border-t pt-2">
                            {t('advanced.streaks.subtext')}
                          </p>
                        </div>
                      ) : (
                        <div className="py-12 text-center text-sm text-muted-foreground">{t('advanced.noData')}</div>
                      )}
                    </CardContent>
                  </Card>
                </div>

              </>
            ) : (
              <Card className="max-w-2xl mx-auto text-center">
                <CardHeader className="space-y-3">
                  <div className="flex justify-center">
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                      {t('gating.badge')}
                    </Badge>
                  </div>
                  <CardTitle className="text-2xl font-semibold">
                    {t('gating.title')}
                  </CardTitle>
                  <CardDescription>
                    {t('gating.description')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3">
                  <Button onClick={() => setUpgradeModalOpen(true)} className="gap-2">
                    <BarChart3 className="h-4 w-4" />
                    {t('gating.cta')}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {t('gating.subtext')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Comprehensive Analytics Summary */}
          <Card className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900 dark:to-gray-900 border-2 border-dashed border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <BarChart3 className="h-6 w-6" />
                {t('summary.title', { timeframe: currentTimeframeLabel })}
              </CardTitle>
              <CardDescription className="text-lg">
                {t('summary.description')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                <div className="text-center">
                  <div className={`text-3xl font-bold ${getTrendColor(analyticsMetrics.overview.totalPnl)}`}>
                    {formatCurrency(analyticsMetrics.overview.totalPnl)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{summaryMetricLabels.totalPnl}</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {formatNumber(analyticsMetrics.overview.totalTrades)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{summaryMetricLabels.totalTrades}</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {formatWinRate(analyticsMetrics.overview.winRate)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{summaryMetricLabels.winRate}</div>
                </div>
                <div className="text-center">
                  <div className={`text-3xl font-bold ${
                    analyticsMetrics.overview.profitFactor >= 1 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {analyticsMetrics.overview.profitFactor.toFixed(2)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{summaryMetricLabels.profitFactor}</div>
                </div>
                <div className="text-center">
                  <div className={`text-3xl font-bold ${getTrendColor(analyticsMetrics.overview.expectancy)}`}>
                    {formatCurrency(analyticsMetrics.overview.expectancy)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{summaryMetricLabels.expectancy}</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {analyticsMetrics.overview.riskRewardRatio.toFixed(2)}:1
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{summaryMetricLabels.riskReward}</div>
                </div>
              </div>
              
              {/* Performance Badge */}
              <div className="mt-6 flex justify-center">
                {performanceBadge && (
                  <Badge 
                    className={`text-lg px-6 py-2 ${performanceBadge.class}`}
                  >
                    {t('summary.performanceBadge', { label: performanceBadge.label })}
                  </Badge>
                )}
              </div>
              
              {/* Quick Insights */}
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="font-semibold text-blue-600 mb-2">{t('summary.quickInsights.bestSymbol.title')}</div>
                    <div className="font-bold text-lg">
                      {analyticsMetrics.charts.symbolPerformance[0]?.symbol || t('commonLabels.notAvailable')}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">
                      {analyticsMetrics.charts.symbolPerformance[0] ? 
                        formatCurrency(analyticsMetrics.charts.symbolPerformance[0].totalPnl) : t('insights.noData')
                      }
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="font-semibold text-green-600 mb-2">{t('summary.quickInsights.consistency.title')}</div>
                    <div className="font-bold text-lg">
                      {analyticsMetrics.insights.monthlyConsistency.toFixed(0)}%
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">
                      {t('summary.quickInsights.consistency.subtitle')}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="font-semibold text-orange-600 mb-2">{t('summary.quickInsights.avgSize.title')}</div>
                    <div className="font-bold text-lg">
                      {formatCurrency(analyticsMetrics.overview.avgTradeSize)}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">
                      {t('summary.quickInsights.avgSize.subtitle')}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <UpgradeModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
        feature="advanced-analytics"
        currentPlan={currentPlan}
      />
    </div>
  );
};

export default AnalyticsPage;
