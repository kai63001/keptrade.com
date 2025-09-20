'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useActivePortfolio } from '@/store/portfolio-store';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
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
  ReferenceLine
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
  Clock,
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
  Meh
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
    totalPnl: number;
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
}

// Helper functions for data validation and formatting
const safeNumber = (value: unknown): number => {
  const num = Number(value);
  return isNaN(num) || !isFinite(num) ? 0 : num;
};

const safePercent = (numerator: unknown, denominator: unknown): number => {
  const num = safeNumber(numerator);
  const den = safeNumber(denominator);
  return den === 0 ? 0 : Math.round((num / den) * 100);
};

const calculateWinRate = (wins: number, losses: number): number => {
  // Win rate should be wins / (wins + losses), excluding breakeven trades
  const totalTradesWithOutcome = wins + losses;
  return totalTradesWithOutcome === 0 ? 0 : Math.round((wins / totalTradesWithOutcome) * 100);
};

const formatCurrency = (value: unknown): string => {
  return new Intl.NumberFormat('en-US', {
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


const getPerformanceBadge = (profitFactor: number) => {
  if (profitFactor >= 2) return { label: 'Excellent', class: 'bg-green-600 text-white' };
  if (profitFactor >= 1.5) return { label: 'Good', class: 'bg-blue-600 text-white' };
  if (profitFactor >= 1) return { label: 'Profitable', class: 'bg-yellow-600 text-white' };
  return { label: 'Needs Work', class: 'bg-red-600 text-white' };
};

const AnalyticsPage = () => {
  const { user } = useUser();
  const activePortfolio = useActivePortfolio();
  const [timeframe, setTimeframe] = useState<string>('30d');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // Load analytics data
  const loadAnalytics = useCallback(async () => {
    if (!activePortfolio?.id) {
      setError('No active portfolio selected. Please select a portfolio from the top left.');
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
        throw new Error(errorData.error || 'Failed to load analytics');
      }

      const data = await response.json();
      setAnalyticsData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activePortfolio?.id, timeframe]);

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

    // Use calculated win rate instead of raw data to ensure correctness
    const winRate = calculateWinRate(wins, losses);

    // Process daily performance data with cumulative calculation
    const dailyChart = (performance.daily || []).map((d, index) => {
      const pnl = safeNumber(d.totalPnl);
      return {
        date: d.date ? new Date(d.date).toLocaleDateString() : `Day ${index + 1}`,
        totalPnl: pnl,
        totalTrades: safeNumber(d.totalTrades),
        wins: safeNumber(d.wins),
        losses: safeNumber(d.losses),
        cumulative: 0, // Will be calculated below
        winRate: safePercent(d.wins, d.totalTrades)
      };
    });

    // Calculate cumulative P&L
    let cumulative = 0;
    dailyChart.forEach(d => {
      cumulative += d.totalPnl;
      d.cumulative = cumulative;
    });

    // Process monthly data
    const monthlyChart = (performance.monthly || []).map((m, index) => ({
      month: m.month ? new Date(m.month + '-01').toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      }) : `Month ${index + 1}`,
      totalTrades: safeNumber(m.totalTrades),
      totalPnl: safeNumber(m.totalPnl),
      winRate: safeNumber(m.winRate)
    }));

    // Process symbol performance with safety and sort by performance
    const safeSymbolPerformance = symbolPerformance.map(s => ({
      symbol: s.symbol || 'Unknown',
      totalTrades: safeNumber(s.totalTrades),
      totalPnl: safeNumber(s.totalPnl),
      avgPnl: safeNumber(s.avgPnl),
      winRate: safeNumber(s.winRate)
    })).sort((a, b) => b.totalPnl - a.totalPnl);

    // Win/Loss distribution for pie chart
    const winLossChart = [
      { name: 'Winning Trades', value: wins, color: '#10b981' },
      { name: 'Losing Trades', value: losses, color: '#ef4444' },
      { name: 'Breakeven Trades', value: breakeven, color: '#6b7280' }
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
      if (!acc[weekIndex]) acc[weekIndex] = { week: `Week ${weekIndex + 1}`, pnl: 0, trades: 0 };
      acc[weekIndex].pnl += day.totalPnl;
      acc[weekIndex].trades += day.totalTrades;
      return acc;
    }, [] as Array<{week: string; pnl: number; trades: number}>);
    
    // Best performing periods
    const bestDay = dailyChart.reduce((best, day) => day.totalPnl > best.totalPnl ? day : best, dailyChart[0] || { date: 'N/A', totalPnl: 0 });
    const worstDay = dailyChart.reduce((worst, day) => day.totalPnl < worst.totalPnl ? day : worst, dailyChart[0] || { date: 'N/A', totalPnl: 0 });
    
    // Trading session analysis (mock data for demo - would need actual session data)
    const sessionData = [
      { session: 'Asian', trades: Math.floor(totalTrades * 0.2), pnl: totalPnl * 0.15, winRate: winRate * 0.8 },
      { session: 'European', trades: Math.floor(totalTrades * 0.4), pnl: totalPnl * 0.45, winRate: winRate * 1.1 },
      { session: 'American', trades: Math.floor(totalTrades * 0.4), pnl: totalPnl * 0.4, winRate: winRate * 0.95 }
    ];
    
    // Monthly consistency score
    const monthlyConsistency = monthlyChart.length > 0 ? 
      monthlyChart.filter(m => m.totalPnl > 0).length / monthlyChart.length * 100 : 0;
    
    // Process playbook performance data
    const safePlaybookPerformance = playbookPerformance.map(p => ({
      playbookId: p.playbookId,
      playbookName: p.playbookName || 'Unknown Playbook',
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
        name: 'Rule Compliant',
        value: playbookCompliance.compliantTrades,
        avgPnl: playbookCompliance.avgCompliantPnl,
        color: '#10b981'
      },
      {
        name: 'Non-Compliant',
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
        sessionData,
        symbolPerformance: safeSymbolPerformance,
        tradeTypeData: tradeTypePerformance.map(t => ({
          type: t.type || 'Unknown',
          totalTrades: safeNumber(t.totalTrades),
          totalPnl: safeNumber(t.totalPnl),
          winRate: safeNumber(t.winRate)
        })),
        statusData: statusDistribution.map(s => ({
          status: s.status || 'Unknown',
          count: safeNumber(s.count),
          totalPnl: safeNumber(s.totalPnl)
        })),
        complianceChart
      },
      playbooks: {
        performance: safePlaybookPerformance,
        compliance: playbookCompliance,
        mostUsed: mostUsedPlaybooks.map(p => ({
          playbookId: p.playbookId,
          playbookName: p.playbookName || 'Unknown Playbook',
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
          label: p.wasPlanned ? 'Planned' : 'Unplanned',
          count: safeNumber(p.count),
          avgPnl: safeNumber(p.avgPnl),
          totalPnl: safeNumber(p.totalPnl),
          winRate: safeNumber(p.winRate)
        })),
        ruleFollowing: emotionalAnalysis.ruleFollowing.map(r => ({
          followedRules: r.followedRules,
          label: r.followedRules ? 'Followed Rules' : 'Broke Rules',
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
      }
    };
  }, [analyticsData, calculateSharpeRatio]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Authentication Required</h2>
          <p className="text-muted-foreground">Please sign in to access analytics.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trade Analytics</h1>
          <p className="text-muted-foreground mt-2">
            {activePortfolio ? (
              <>Analyzing <span className="font-semibold">{activePortfolio.name}</span> trading performance</>
            ) : (
              'Select a portfolio from the top left to view analytics'
            )}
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
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">7 Days</SelectItem>
              <SelectItem value="30d">30 Days</SelectItem>
              <SelectItem value="90d">90 Days</SelectItem>
              <SelectItem value="1y">1 Year</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>

          <Button 
            onClick={loadAnalytics} 
            disabled={loading}
            size="sm"
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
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
            <h3 className="text-lg font-semibold mb-2">No Portfolio Selected</h3>
            <p className="text-muted-foreground mb-4">
              Please select a portfolio from the dropdown in the top left corner to view analytics.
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
                <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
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
                  Unrealized: {formatCurrency(analyticsMetrics.overview.unrealizedPnl)}
                </p>
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-blue-500 to-blue-600"></div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatWinRate(analyticsMetrics.overview.winRate)}
                </div>
                <div className="mt-2">
                  <Progress value={analyticsMetrics.overview.winRate} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>{formatNumber(analyticsMetrics.breakdown.wins)}W</span>
                    <span>{formatNumber(analyticsMetrics.breakdown.losses)}L</span>
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-green-500 to-green-600"></div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Trades</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatNumber(analyticsMetrics.overview.totalTrades)}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Avg Size: {formatCurrency(analyticsMetrics.overview.avgTradeSize)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Volume: {formatCurrency(analyticsMetrics.overview.totalVolume)}
                </p>
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-purple-500 to-purple-600"></div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Profit Factor</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  <div className={`text-2xl font-bold ${getTrendColor(analyticsMetrics.overview.profitFactor - 1)}`}>
                    {analyticsMetrics.overview.profitFactor.toFixed(2)}
                  </div>
                  <Badge className={getPerformanceBadge(analyticsMetrics.overview.profitFactor).class}>
                    {getPerformanceBadge(analyticsMetrics.overview.profitFactor).label}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Risk/Reward: {analyticsMetrics.overview.riskRewardRatio.toFixed(2)}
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
                Daily P&L Performance
              </CardTitle>
              <CardDescription>Daily profit and loss with cumulative trend</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={analyticsMetrics.charts.dailyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#666" fontSize={12} />
                  <Tooltip 
                    formatter={(value, name) => {
                      if (name === 'Daily Trades') return [formatNumber(value), name];
                      return [formatCurrency(value), name];
                    }}
                    contentStyle={{ backgroundColor: 'white', border: '1px solid #ccc', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="totalPnl" fill="#3b82f6" fillOpacity={0.6} name="Daily P&L" />
                  <Line yAxisId="left" type="monotone" dataKey="cumulative" stroke="#10b981" strokeWidth={3} name="Cumulative P&L" />
                  <Line yAxisId="right" type="monotone" dataKey="totalTrades" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" name="Daily Trades" />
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
                Monthly Performance Breakdown
              </CardTitle>
              <CardDescription>Monthly P&L trends with win rate correlation</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <ComposedChart data={analyticsMetrics.charts.monthlyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#666" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#666" fontSize={12} />
                  <Tooltip 
                    formatter={(value, name) => {
                      if (name === 'Win Rate') return [formatWinRate(value), name];
                      return [formatCurrency(value), name];
                    }}
                    contentStyle={{ backgroundColor: 'white', border: '1px solid #ccc', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="totalPnl" fill="#8b5cf6" name="Monthly P&L" />
                  <Area yAxisId="right" type="monotone" dataKey="winRate" stroke="#ef4444" fill="#ef444440" name="Win Rate" />
                  <ReferenceLine yAxisId="left" y={0} stroke="#ef4444" strokeDasharray="2 2" />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Weekly Performance & Trading Sessions */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Weekly Performance
                </CardTitle>
                <CardDescription>Week-by-week performance analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analyticsMetrics.charts.weeklyPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="week" stroke="#666" fontSize={12} />
                    <YAxis stroke="#666" fontSize={12} />
                    <Tooltip formatter={(value) => [formatCurrency(value), 'Weekly P&L']} />
                    <Bar dataKey="pnl" fill="#06b6d4" />
                    <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="2 2" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Trading Sessions
                </CardTitle>
                <CardDescription>Performance by trading session</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analyticsMetrics.charts.sessionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="session" stroke="#666" fontSize={12} />
                    <YAxis stroke="#666" fontSize={12} />
                    <Tooltip formatter={(value) => [formatCurrency(value), 'Session P&L']} />
                    <Bar dataKey="pnl" fill="#10b981" />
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
                Top Performing Symbols
              </CardTitle>
              <CardDescription>Your most profitable trading instruments</CardDescription>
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
                          {formatNumber(symbol.totalTrades)} trades • {formatWinRate(symbol.winRate)} win rate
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
                        Avg: {formatCurrency(symbol.avgPnl)}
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
                  Best Trading Day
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
                  {formatNumber(analyticsMetrics.insights.bestDay.totalTrades)} trades executed
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900 dark:to-red-800 border-red-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-800 dark:text-red-200">
                  <TrendingDown className="h-5 w-5" />
                  Challenging Day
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
                  {formatNumber(analyticsMetrics.insights.worstDay.totalTrades)} trades executed
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900 dark:to-blue-800 border-blue-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
                  <Percent className="h-5 w-5" />
                  Monthly Consistency
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {analyticsMetrics.insights.monthlyConsistency.toFixed(1)}%
                </div>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  Profitable months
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
                  Win/Loss Distribution
                </CardTitle>
                <CardDescription>Trade outcome breakdown with detailed analysis</CardDescription>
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
                      label={({ name, value, percent }) => `${name}: ${value} (${(Number(percent) * 100).toFixed(1)}%)`}
                    >
                      {analyticsMetrics.charts.winLossChart.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [formatNumber(value), 'Trades']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Risk Summary
                </CardTitle>
                <CardDescription>Comprehensive risk analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <div className="text-xl font-bold text-green-600">{formatCurrency(analyticsMetrics.risk.maxProfit)}</div>
                      <div className="text-xs text-green-700 dark:text-green-400">Best Trade</div>
                    </div>
                    <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                      <div className="text-xl font-bold text-red-600">{formatCurrency(analyticsMetrics.risk.maxDrawdown)}</div>
                      <div className="text-xs text-red-700 dark:text-red-400">Max Drawdown</div>
                    </div>
                  </div>
                  <div className="space-y-2 pt-2 border-t">
                    <div className="flex justify-between">
                      <span>Average Win:</span>
                      <span className="font-semibold text-green-600">{formatCurrency(analyticsMetrics.risk.avgWin)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Average Loss:</span>
                      <span className="font-semibold text-red-600">{formatCurrency(analyticsMetrics.risk.avgLoss)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Risk/Reward Ratio:</span>
                      <span className="font-semibold">{analyticsMetrics.overview.riskRewardRatio.toFixed(2)}:1</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Expectancy:</span>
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
                  Playbook Performance Analysis
                </h2>
              </div>

              {/* Playbook Performance Overview */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900 dark:to-indigo-800 border-blue-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
                      <BookOpen className="h-5 w-5" />
                      Active Playbooks
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                      {analyticsMetrics.playbooks.performance.length}
                    </div>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      Used in trading
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900 dark:to-emerald-800 border-green-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-green-800 dark:text-green-200">
                      <CheckCircle className="h-5 w-5" />
                      Compliance Rate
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
                      {formatNumber(analyticsMetrics.playbooks.compliance.compliantTrades)} / {formatNumber(analyticsMetrics.playbooks.compliance.totalTradesWithPlaybooks)} trades
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-50 to-violet-100 dark:from-purple-900 dark:to-violet-800 border-purple-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-purple-800 dark:text-purple-200">
                      <Star className="h-5 w-5" />
                      Best Playbook
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-purple-600 dark:text-purple-400 mb-1">
                      {analyticsMetrics.playbooks.bestPlaybook?.playbookName || 'No data'}
                    </div>
                    <div className={`text-xl font-bold ${getTrendColor(analyticsMetrics.playbooks.bestPlaybook?.totalPnl || 0)}`}>
                      {analyticsMetrics.playbooks.bestPlaybook ? formatCurrency(analyticsMetrics.playbooks.bestPlaybook.totalPnl) : 'N/A'}
                    </div>
                    <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                      {analyticsMetrics.playbooks.bestPlaybook ? formatWinRate(analyticsMetrics.playbooks.bestPlaybook.winRate) : '0%'} win rate
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-900 dark:to-amber-800 border-orange-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-orange-800 dark:text-orange-200">
                      <Users className="h-5 w-5" />
                      Most Used
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-orange-600 dark:text-orange-400 mb-1">
                      {analyticsMetrics.playbooks.mostUsed[0]?.playbookName || 'No data'}
                    </div>
                    <div className="text-xl font-bold text-orange-600">
                      {analyticsMetrics.playbooks.mostUsed[0] ? formatNumber(analyticsMetrics.playbooks.mostUsed[0].usageCount) : 0} trades
                    </div>
                    <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                      {analyticsMetrics.playbooks.mostUsed[0] ? formatWinRate(analyticsMetrics.playbooks.mostUsed[0].successRate) : '0%'} success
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
                      Rule Compliance Analysis
                    </CardTitle>
                    <CardDescription>Impact of following vs not following trading rules</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">
                            {formatCurrency(analyticsMetrics.playbooks.compliance.avgCompliantPnl)}
                          </div>
                          <div className="text-sm text-green-700 dark:text-green-400">Avg P&L (Compliant)</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {formatNumber(analyticsMetrics.playbooks.compliance.compliantTrades)} trades
                          </div>
                        </div>
                        <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-red-600">
                            {formatCurrency(analyticsMetrics.playbooks.compliance.avgNonCompliantPnl)}
                          </div>
                          <div className="text-sm text-red-700 dark:text-red-400">Avg P&L (Non-Compliant)</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {formatNumber(analyticsMetrics.playbooks.compliance.nonCompliantTrades)} trades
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
                            label={({ name, percent }) => `${name}: ${(Number(percent) * 100).toFixed(1)}%`}
                          >
                            {analyticsMetrics.charts.complianceChart.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => [formatNumber(value), 'Trades']} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Playbook Performance Ranking
                    </CardTitle>
                    <CardDescription>Top performing playbooks by total P&L</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={analyticsMetrics.playbooks.performance.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="playbookName" stroke="#666" fontSize={11} angle={-45} textAnchor="end" height={80} />
                        <YAxis stroke="#666" fontSize={12} />
                        <Tooltip 
                          formatter={(value) => [formatCurrency(value), 'Total P&L']}
                          labelFormatter={(label) => `Playbook: ${label}`}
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
                    Detailed Playbook Performance
                  </CardTitle>
                  <CardDescription>Comprehensive analysis of all your trading playbooks</CardDescription>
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
                              <span>{formatNumber(playbook.totalTrades)} trades</span>
                              <span>•</span>
                              <span>{formatWinRate(playbook.winRate)} win rate</span>
                              <span>•</span>
                              <span className={playbook.complianceRate >= 80 ? 'text-green-600' : playbook.complianceRate >= 60 ? 'text-yellow-600' : 'text-red-600'}>
                                {formatWinRate(playbook.complianceRate)} compliance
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
                            Avg: {formatCurrency(playbook.avgPnl)}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {formatNumber(playbook.wins)}W / {formatNumber(playbook.losses)}L / {formatNumber(playbook.breakeven)}BE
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
                  Trading Psychology & Emotional Analysis
                </h2>
              </div>

              {/* Emotional Overview Cards */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-gradient-to-br from-pink-50 to-rose-100 dark:from-pink-900 dark:to-rose-800 border-pink-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-pink-800 dark:text-pink-200">
                      <Heart className="h-5 w-5" />
                      Most Common Emotion
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-pink-600 dark:text-pink-400 mb-1">
                      {analyticsMetrics.emotional.emotionsBefore[0]?.emotion || 'No data'}
                    </div>
                    <div className="text-xl font-bold text-pink-600">
                      {analyticsMetrics.emotional.emotionsBefore[0] ? formatNumber(analyticsMetrics.emotional.emotionsBefore[0].count) : 0} trades
                    </div>
                    <p className="text-xs text-pink-700 dark:text-pink-300 mt-1">
                      Avg P&L: {analyticsMetrics.emotional.emotionsBefore[0] ? formatCurrency(analyticsMetrics.emotional.emotionsBefore[0].avgPnl) : '$0'}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900 dark:to-emerald-800 border-green-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-green-800 dark:text-green-200">
                      <CheckCircle className="h-5 w-5" />
                      Planned vs Impulse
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
                              {formatNumber(analysis.count)} trades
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
                      Rule Discipline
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
                              {formatNumber(rule.count)} trades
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
                      Best Market Condition
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold text-purple-600 dark:text-purple-400 mb-1">
                      {analyticsMetrics.emotional.marketConditions[0]?.condition || 'No data'}
                    </div>
                    <div className={`text-xl font-bold ${getTrendColor(analyticsMetrics.emotional.marketConditions[0]?.totalPnl || 0)}`}>
                      {analyticsMetrics.emotional.marketConditions[0] ? formatCurrency(analyticsMetrics.emotional.marketConditions[0].totalPnl) : '$0'}
                    </div>
                    <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                      {analyticsMetrics.emotional.marketConditions[0] ? formatNumber(analyticsMetrics.emotional.marketConditions[0].count) : 0} trades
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
                      Emotions Before Trading
                    </CardTitle>
                    <CardDescription>How your pre-trade emotions affect performance</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={analyticsMetrics.emotional.emotionsBefore.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="emotion" stroke="#666" fontSize={11} angle={-45} textAnchor="end" height={80} />
                        <YAxis stroke="#666" fontSize={12} />
                        <Tooltip 
                          formatter={(value, name) => {
                            if (name === 'Avg P&L') return [formatCurrency(value), name];
                            if (name === 'Win Rate') return [formatWinRate(value), name];
                            return [formatNumber(value), name];
                          }}
                        />
                        <Legend />
                        <Bar dataKey="avgPnl" fill="#8b5cf6" name="Avg P&L" />
                        <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="2 2" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      Confidence Level Analysis
                    </CardTitle>
                    <CardDescription>Performance correlation with confidence levels (1-10)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <ComposedChart data={analyticsMetrics.emotional.confidenceLevels}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="level" stroke="#666" />
                        <YAxis yAxisId="left" stroke="#666" />
                        <YAxis yAxisId="right" orientation="right" stroke="#666" />
                        <Tooltip 
                          formatter={(value, name) => {
                            if (name === 'Avg P&L') return [formatCurrency(value), name];
                            if (name === 'Win Rate') return [formatWinRate(value), name];
                            return [formatNumber(value), name];
                          }}
                        />
                        <Legend />
                        <Bar yAxisId="left" dataKey="avgPnl" fill="#10b981" name="Avg P&L" />
                        <Line yAxisId="right" type="monotone" dataKey="winRate" stroke="#3b82f6" strokeWidth={3} name="Win Rate" />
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
                      Market Conditions Performance
                    </CardTitle>
                    <CardDescription>Your performance in different market environments</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analyticsMetrics.emotional.marketConditions.map((condition, index) => (
                        <div key={condition.condition} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className={`w-3 h-3 rounded-full ${
                              condition.totalPnl >= 0 ? 'bg-green-500' : 'bg-red-500'
                            }`}></div>
                            <div>
                              <div className="font-semibold capitalize">{condition.condition}</div>
                              <div className="text-sm text-muted-foreground">
                                {formatNumber(condition.count)} trades • {formatWinRate(condition.winRate)} win rate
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
                              Avg: {formatCurrency(condition.avgPnl)}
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
                      Emotions After Trading
                    </CardTitle>
                    <CardDescription>Post-trade emotional states and outcomes</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analyticsMetrics.emotional.emotionsAfter.slice(0, 6).map((emotion, index) => (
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
                                {formatNumber(emotion.count)} occurrences
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-lg font-bold ${getTrendColor(emotion.avgPnl)}`}>
                              {formatCurrency(emotion.avgPnl)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {formatWinRate(emotion.winRate)} win rate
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
                    Trading Psychology Insights
                  </CardTitle>
                  <CardDescription>Key behavioral patterns affecting your trading performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className="text-3xl mb-2">🎯</div>
                      <div className="font-semibold mb-2">Planning Impact</div>
                      <div className="text-sm text-muted-foreground">
                        {analyticsMetrics.emotional.planningAnalysis.find(p => p.wasPlanned) && analyticsMetrics.emotional.planningAnalysis.find(p => !p.wasPlanned) ? (
                          <>
                            Planned trades perform {' '}
                            {((analyticsMetrics.emotional.planningAnalysis.find(p => p.wasPlanned)?.avgPnl || 0) - 
                              (analyticsMetrics.emotional.planningAnalysis.find(p => !p.wasPlanned)?.avgPnl || 0)) >= 0 ? 
                              'better' : 'worse'} than impulse trades
                          </>
                        ) : 'Insufficient data for comparison'}
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-3xl mb-2">📏</div>
                      <div className="font-semibold mb-2">Rule Discipline</div>
                      <div className="text-sm text-muted-foreground">
                        {analyticsMetrics.emotional.ruleFollowing.find(r => r.followedRules) && analyticsMetrics.emotional.ruleFollowing.find(r => !r.followedRules) ? (
                          <>
                            Following rules improves performance by {' '}
                            {formatCurrency(Math.abs(
                              (analyticsMetrics.emotional.ruleFollowing.find(r => r.followedRules)?.avgPnl || 0) - 
                              (analyticsMetrics.emotional.ruleFollowing.find(r => !r.followedRules)?.avgPnl || 0)
                            ))} per trade
                          </>
                        ) : 'Insufficient data for comparison'}
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-3xl mb-2">💪</div>
                      <div className="font-semibold mb-2">Optimal Confidence</div>
                      <div className="text-sm text-muted-foreground">
                        {analyticsMetrics.emotional.confidenceLevels.length > 0 ? (
                          <>
                            Best performance at confidence level {' '}
                            {analyticsMetrics.emotional.confidenceLevels.reduce((best, current) => 
                              current.avgPnl > best.avgPnl ? current : best
                            ).level}/10
                          </>
                        ) : 'No confidence data available'}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Comprehensive Analytics Summary */}
          <Card className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900 dark:to-gray-900 border-2 border-dashed border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <BarChart3 className="h-6 w-6" />
                Trading Performance Summary - {timeframe}
              </CardTitle>
              <CardDescription className="text-lg">
                Complete overview of your trading analytics for the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                <div className="text-center">
                  <div className={`text-3xl font-bold ${getTrendColor(analyticsMetrics.overview.totalPnl)}`}>
                    {formatCurrency(analyticsMetrics.overview.totalPnl)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Total P&L</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {formatNumber(analyticsMetrics.overview.totalTrades)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Trades</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {formatWinRate(analyticsMetrics.overview.winRate)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Win Rate</div>
                </div>
                <div className="text-center">
                  <div className={`text-3xl font-bold ${
                    analyticsMetrics.overview.profitFactor >= 1 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {analyticsMetrics.overview.profitFactor.toFixed(2)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Profit Factor</div>
                </div>
                <div className="text-center">
                  <div className={`text-3xl font-bold ${getTrendColor(analyticsMetrics.overview.expectancy)}`}>
                    {formatCurrency(analyticsMetrics.overview.expectancy)}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Expectancy</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {analyticsMetrics.overview.riskRewardRatio.toFixed(2)}:1
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Risk/Reward</div>
                </div>
              </div>
              
              {/* Performance Badge */}
              <div className="mt-6 flex justify-center">
                <Badge 
                  className={`text-lg px-6 py-2 ${getPerformanceBadge(analyticsMetrics.overview.profitFactor).class}`}
                >
                  {getPerformanceBadge(analyticsMetrics.overview.profitFactor).label} Trading Performance
                </Badge>
              </div>
              
              {/* Quick Insights */}
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="font-semibold text-blue-600 mb-2">Best Symbol</div>
                    <div className="font-bold text-lg">
                      {analyticsMetrics.charts.symbolPerformance[0]?.symbol || 'N/A'}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">
                      {analyticsMetrics.charts.symbolPerformance[0] ? 
                        formatCurrency(analyticsMetrics.charts.symbolPerformance[0].totalPnl) : 'No data'
                      }
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="font-semibold text-green-600 mb-2">Consistency Score</div>
                    <div className="font-bold text-lg">
                      {analyticsMetrics.insights.monthlyConsistency.toFixed(0)}%
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">
                      Monthly profitability
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                    <div className="font-semibold text-orange-600 mb-2">Avg Trade Size</div>
                    <div className="font-bold text-lg">
                      {formatCurrency(analyticsMetrics.overview.avgTradeSize)}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">
                      Position sizing
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;