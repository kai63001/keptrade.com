import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';

export interface AnalyticsData {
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

export interface UseAnalyticsOptions {
  portfolioId?: string;
  timeframe?: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export const useAnalytics = (options: UseAnalyticsOptions = {}) => {
  const { user } = useUser();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [lastFetch, setLastFetch] = useState<Date | null>(null);

  const {
    portfolioId,
    timeframe = '30d',
    autoRefresh = false,
    refreshInterval = 5 * 60 * 1000 // 5 minutes
  } = options;

  const fetchAnalytics = useCallback(async (
    targetPortfolioId?: string,
    targetTimeframe?: string
  ) => {
    const finalPortfolioId = targetPortfolioId || portfolioId;
    const finalTimeframe = targetTimeframe || timeframe;

    if (!finalPortfolioId || !user) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `/api/analytics?portfolioId=${finalPortfolioId}&timeframe=${finalTimeframe}`,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch analytics');
      }

      const analyticsData = await response.json();
      setData(analyticsData);
      setLastFetch(new Date());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch analytics';
      setError(errorMessage);
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [portfolioId, timeframe, user]);

  // Initial fetch when dependencies change
  useEffect(() => {
    if (portfolioId && user) {
      fetchAnalytics();
    }
  }, [fetchAnalytics, portfolioId, user]);

  // Auto refresh setup
  useEffect(() => {
    if (!autoRefresh || !portfolioId || !user) {
      return;
    }

    const interval = setInterval(() => {
      fetchAnalytics();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, fetchAnalytics, portfolioId, user]);

  const refresh = useCallback(
    (targetPortfolioId?: string, targetTimeframe?: string) => {
      return fetchAnalytics(targetPortfolioId, targetTimeframe);
    },
    [fetchAnalytics]
  );

  const isStale = useCallback((maxAge: number = 5 * 60 * 1000) => {
    if (!lastFetch) return true;
    return Date.now() - lastFetch.getTime() > maxAge;
  }, [lastFetch]);

  return {
    data,
    loading,
    error,
    lastFetch,
    refresh,
    isStale,
    // Computed values for convenience
    hasData: data !== null,
    isEmpty: data?.overview?.totalTrades === 0,
    isProfit: (data?.overview?.totalPnl || 0) > 0,
    // Quick access to key metrics
    totalPnl: data?.overview?.totalPnl || 0,
    winRate: data?.overview?.winRate || 0,
    totalTrades: data?.overview?.totalTrades || 0,
    profitFactor: data?.riskMetrics?.profitFactor || 0,
  };
};

export default useAnalytics;