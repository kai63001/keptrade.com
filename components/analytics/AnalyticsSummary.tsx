'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Target, 
  Activity,
  BarChart3
} from 'lucide-react';
import { AnalyticsData } from '@/hooks/useAnalytics';

interface AnalyticsSummaryProps {
  data: AnalyticsData;
  className?: string;
}

export const AnalyticsSummary = ({ data, className }: AnalyticsSummaryProps) => {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const getTrendIcon = (value: number) => {
    return value >= 0 ? (
      <TrendingUp className="h-4 w-4 text-green-600" />
    ) : (
      <TrendingDown className="h-4 w-4 text-red-600" />
    );
  };

  const getTrendColor = (value: number) => {
    return value >= 0 ? 'text-green-600' : 'text-red-600';
  };

  const getPerformanceBadge = (profitFactor: number) => {
    if (profitFactor >= 2) return <Badge variant="default" className="bg-green-600">Excellent</Badge>;
    if (profitFactor >= 1.5) return <Badge variant="default" className="bg-blue-600">Good</Badge>;
    if (profitFactor >= 1) return <Badge variant="secondary">Break Even</Badge>;
    return <Badge variant="destructive">Poor</Badge>;
  };


  return (
    <div className={`grid gap-4 md:grid-cols-2 lg:grid-cols-4 ${className}`}>
      {/* Total P&L Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            {getTrendIcon(data.overview.totalPnl)}
            <div className={`text-2xl font-bold ${getTrendColor(data.overview.totalPnl)}`}>
              {formatCurrency(data.overview.totalPnl)}
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              Unrealized: {formatCurrency(data.overview.unrealizedPnl)}
            </p>
            {getPerformanceBadge(data.riskMetrics.profitFactor)}
          </div>
        </CardContent>
      </Card>

      {/* Win Rate Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
          <Target className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {formatPercentage(data.overview.winRate)}
          </div>
          <div className="mt-2">
            <Progress 
              value={data.overview.winRate} 
              className="h-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{data.winLossBreakdown.wins}W</span>
              <span>{data.winLossBreakdown.losses}L</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Total Trades Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Trades</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {data.overview.totalTrades.toLocaleString()}
          </div>
          <div className="mt-2">
            <p className="text-xs text-muted-foreground">
              Avg Size: {formatCurrency(data.overview.avgTradeSize)}
            </p>
            <p className="text-xs text-muted-foreground">
              Volume: {formatCurrency(data.overview.totalVolume)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Risk Metrics Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Risk Metrics</CardTitle>
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${
            data.riskMetrics.profitFactor >= 1 ? 'text-green-600' : 'text-red-600'
          }`}>
            {data.riskMetrics.profitFactor.toFixed(2)}
          </div>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Max Profit:</span>
              <span className="text-green-600 font-semibold">
                {formatCurrency(data.riskMetrics.maxProfit)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Max Loss:</span>
              <span className="text-red-600 font-semibold">
                {formatCurrency(data.riskMetrics.maxDrawdown)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsSummary;