'use client';

console.log('Dashboard Widget File: Loading real-dashboard-widgets.tsx');

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign, Target, BarChart3, Calendar, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { RealEarningsCalendar } from '@/components/calendar/real-earnings-calendar';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

export function RealDashboardWidgets() {
  const t = useTranslations('dashboard');
  const [selectedDate, setSelectedDate] = React.useState<Date>();
  const { data, loading, error, refetch } = useDashboardData();

  // Debug logging
  React.useEffect(() => {
    console.log('Dashboard Widget: data =', data);
    console.log('Dashboard Widget: loading =', loading);
    console.log('Dashboard Widget: error =', error);
  }, [data, loading, error]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
  };

  const formatChange = (value: number, isPercentage = false) => {
    if (isPercentage) {
      return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
    }
    return value >= 0 ? `+${value}` : `${value}`;
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'neutral') => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <DollarSign className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getTrendColor = (trend: 'up' | 'down' | 'neutral') => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-muted-foreground';
    }
  };

  if (error) {
    return (
      <div className="space-y-6">
        <Alert className="border-destructive/50 text-destructive bg-destructive/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load dashboard data: {error}</span>
            <Button variant="outline" size="sm" onClick={refetch}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total P&L */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.totalPL')}
            </CardTitle>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              getTrendIcon(data?.stats.totalPL.trend || 'neutral')
            )}
          </CardHeader>
          <CardContent>
            <div className={cn(
              "text-2xl font-bold",
              data?.stats.totalPL.value && data.stats.totalPL.value > 0 ? "text-green-600" :
              data?.stats.totalPL.value && data.stats.totalPL.value < 0 ? "text-red-600" :
              "text-muted-foreground"
            )}>
              {loading ? '...' : formatCurrency(data?.stats.totalPL.value || 0)}
            </div>
            <p className={cn("text-xs", getTrendColor(data?.stats.totalPL.trend || 'neutral'))}>
              {loading ? 'Loading...' : (
                data?.stats.totalPL.change !== undefined ?
                  `${formatPercentage(data.stats.totalPL.change)} ${t('stats.fromLastMonth')}` :
                  'No data'
              )}
            </p>
          </CardContent>
        </Card>

        {/* Win Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.winRate')}
            </CardTitle>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              <Target className="h-4 w-4 text-muted-foreground" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : `${(data?.stats.winRate.value || 0).toFixed(1)}%`}
            </div>
            <p className={cn("text-xs", getTrendColor(data?.stats.winRate.trend || 'neutral'))}>
              {loading ? 'Loading...' : (
                data?.stats.winRate.change !== undefined ?
                  `${formatChange(data.stats.winRate.change, true)} ${t('stats.fromLastMonth')}` :
                  'No data'
              )}
            </p>
          </CardContent>
        </Card>

        {/* Total Trades */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.totalTrades')}
            </CardTitle>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : data?.stats.totalTrades.value || 0}
            </div>
            <p className={cn("text-xs", getTrendColor(data?.stats.totalTrades.trend || 'neutral'))}>
              {loading ? 'Loading...' : (
                data?.stats.totalTrades.change !== undefined ?
                  `${formatChange(data.stats.totalTrades.change)} ${t('stats.fromLastMonth')}` :
                  'No data'
              )}
            </p>
          </CardContent>
        </Card>

        {/* Average Trade */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.averageTrade')}
            </CardTitle>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              getTrendIcon(data?.stats.averageTrade.trend || 'neutral')
            )}
          </CardHeader>
          <CardContent>
            <div className={cn(
              "text-2xl font-bold",
              data?.stats.averageTrade.value && data.stats.averageTrade.value > 0 ? "text-green-600" :
              data?.stats.averageTrade.value && data.stats.averageTrade.value < 0 ? "text-red-600" :
              "text-muted-foreground"
            )}>
              {loading ? '...' : formatCurrency(data?.stats.averageTrade.value || 0)}
            </div>
            <p className={cn("text-xs", getTrendColor(data?.stats.averageTrade.trend || 'neutral'))}>
              {loading ? 'Loading...' : (
                data?.stats.averageTrade.change !== undefined ?
                  `${formatCurrency(data.stats.averageTrade.change)} ${t('stats.fromLastMonth')}` :
                  'No data'
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trading Calendar - Full Width */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <span className="text-foreground">{t('widgets.tradingCalendar.title')}</span>
            </div>
            {selectedDate && (
              <div className="text-sm text-muted-foreground font-medium">
                {selectedDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <RealEarningsCalendar
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
            showWeeklySummary={true}
            showStats={true}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Trades */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-muted-foreground" />
              <span className="text-foreground">{t('widgets.recentTrades.title')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-muted/50 border animate-pulse">
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-16"></div>
                      <div className="h-3 bg-muted rounded w-24"></div>
                    </div>
                    <div className="h-4 bg-muted rounded w-20"></div>
                  </div>
                ))}
              </div>
            ) : data?.recentTrades && data.recentTrades.length > 0 ? (
              <div className="space-y-3">
                {data.recentTrades.map((trade) => {
                  const pnl = parseFloat(trade.realizedPnl || trade.unrealizedPnl || '0');
                  const fees = parseFloat(trade.fees || '0');
                  const netPnL = pnl - fees;

                  return (
                    <div key={trade.id} className="flex items-center justify-between p-3 bg-muted/50 border">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          trade.status === 'COMPLETED' && netPnL > 0 ? "bg-green-500" :
                          trade.status === 'COMPLETED' && netPnL < 0 ? "bg-red-500" :
                          (trade.status as string) === 'PARTIAL' ? "bg-blue-500" :
                          trade.status === 'PENDING' ? "bg-yellow-500" : "bg-gray-500"
                        )}></div>
                        <div>
                          <p className="font-medium text-foreground">{trade.symbol}</p>
                          <p className="text-sm text-muted-foreground">
                            {trade.type} • {trade.status}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={cn(
                          "font-medium",
                          netPnL > 0 ? "text-green-700 dark:text-green-400" :
                          netPnL < 0 ? "text-red-700 dark:text-red-400" :
                          "text-muted-foreground"
                        )}>
                          {netPnL !== 0 ? `${netPnL > 0 ? '+' : ''}${formatCurrency(netPnL)}` : '--'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(trade.openTime).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No recent trades found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trading Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-muted-foreground" />
              <span className="text-foreground">Trading Summary</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex justify-between animate-pulse">
                    <div className="h-4 bg-muted rounded w-24"></div>
                    <div className="h-4 bg-muted rounded w-16"></div>
                  </div>
                ))}
              </div>
            ) : data?.summary ? (
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Trades</span>
                  <span className="font-medium">{data.summary.totalTrades}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Completed</span>
                  <span className="font-medium text-green-600">{data.summary.completedTrades}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pending</span>
                  <span className="font-medium text-yellow-600">{data.summary.pendingTrades}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Partial</span>
                  <span className="font-medium text-blue-600">{data.summary.partialTrades || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">This Month</span>
                  <span className="font-medium">{data.summary.thisMonthTrades}</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Month P&L</span>
                    <span className={cn(
                      "font-medium",
                      data.summary.thisMonthPnL > 0 ? "text-green-600" :
                      data.summary.thisMonthPnL < 0 ? "text-red-600" :
                      "text-muted-foreground"
                    )}>
                      {formatCurrency(data.summary.thisMonthPnL)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No trading data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Trading Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-muted-foreground" />
              <span className="text-foreground">Recent Activity (30 days)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex justify-between items-center animate-pulse">
                    <div className="h-3 bg-muted rounded w-20"></div>
                    <div className="h-8 bg-muted rounded w-12"></div>
                  </div>
                ))}
              </div>
            ) : data?.recentActivity && data.recentActivity.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {data.recentActivity.slice(0, 10).map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                    <div className="flex items-center gap-3">
                      <div className="text-sm text-muted-foreground">
                        {new Date(activity.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                      <div className="text-sm font-medium">
                        {activity.trades} trade{activity.trades !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={cn(
                        "text-sm font-medium",
                        activity.pnl > 0 ? "text-green-600" :
                        activity.pnl < 0 ? "text-red-600" :
                        "text-muted-foreground"
                      )}>
                        {formatCurrency(activity.pnl)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No recent activity found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}