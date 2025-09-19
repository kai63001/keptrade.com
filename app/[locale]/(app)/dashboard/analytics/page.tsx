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
  Percent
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