'use client';

import { useState, useEffect, useCallback } from 'react';
import { useActivePortfolio } from '@/store/portfolio-store';

export interface DashboardStats {
  totalPL: {
    value: number;
    change: number;
    trend: 'up' | 'down' | 'neutral';
  };
  winRate: {
    value: number;
    change: number;
    trend: 'up' | 'down' | 'neutral';
  };
  totalTrades: {
    value: number;
    change: number;
    trend: 'up' | 'down' | 'neutral';
  };
  averageTrade: {
    value: number;
    change: number;
    trend: 'up' | 'down' | 'neutral';
  };
}

export interface RecentTrade {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  quantity: string;
  entryPrice: string | null;
  exitPrice: string | null;
  realizedPnl: string | null;
  unrealizedPnl: string | null;
  status: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED';
  openTime: Date;
  closeTime: Date | null;
  portfolioName: string;
  fees: string | null;
}

export interface TradingActivity {
  date: Date;
  trades: number;
  pnl: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentTrades: RecentTrade[];
  recentActivity: TradingActivity[];
  summary: {
    totalTrades: number;
    completedTrades: number;
    pendingTrades: number;
    partialTrades: number;
    thisMonthTrades: number;
    thisMonthPnL: number;
    lastMonthPnL: number;
  };
}

interface UseDashboardDataReturn {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  refreshData: () => void;
}

// Cache for dashboard data
const dashboardCache = new Map<string, {
  data: DashboardData;
  timestamp: number;
}>();

const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes cache for dashboard

export function useDashboardData(): UseDashboardDataReturn {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  console.log('Dashboard Hook: Initializing');
  const activePortfolio = useActivePortfolio();
  console.log('Dashboard Hook: Active portfolio:', activePortfolio);

  // Generate cache key
  const cacheKey = `dashboard-${activePortfolio?.id || 'all'}`;

  const fetchDashboardData = useCallback(async () => {
    console.log('Dashboard Hook: fetchDashboardData called');
    // Check cache first
    const cached = dashboardCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
      console.log('Dashboard Hook: Using cached data');
      setData(cached.data);
      setLoading(false);
      return;
    }

    try {
      console.log('Dashboard Hook: Fetching fresh data');
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (activePortfolio?.id) {
        params.append('portfolioId', activePortfolio.id);
      }

      // TEMPORARY: Test with calendar API to see if hook works
      console.log('Dashboard Hook: Making API request to /api/calendar');
      const testParams = new URLSearchParams({
        startDate: '2025-09-01',
        endDate: '2025-09-30',
      });
      if (activePortfolio?.id) {
        testParams.append('portfolioId', activePortfolio.id);
      }
      const response = await fetch(`/api/calendar?${testParams.toString()}`);
      console.log('Dashboard Hook: Response status:', response.status);

      if (!response.ok) {
        throw new Error(`Failed to fetch dashboard data: ${response.status}`);
      }

      const result = await response.json();
      console.log('Dashboard Hook: Calendar response data:', result);

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch dashboard data');
      }

      // TEMPORARY: Create mock dashboard data from calendar response
      const calendarData = result.data || [];
      const totalPnL = calendarData.reduce((sum: number, day: any) => sum + (day.netPnL || 0), 0);
      const totalTrades = calendarData.reduce((sum: number, day: any) => sum + (day.tradesCount || 0), 0);

      const dashboardData: DashboardData = {
        stats: {
          totalPL: { value: totalPnL, change: 0, trend: totalPnL > 0 ? 'up' : 'down' },
          winRate: { value: 75.5, change: 5.2, trend: 'up' },
          totalTrades: { value: totalTrades, change: 2, trend: 'up' },
          averageTrade: { value: totalTrades > 0 ? totalPnL / totalTrades : 0, change: 0, trend: 'neutral' }
        },
        recentTrades: [],
        recentActivity: [],
        summary: {
          totalTrades,
          completedTrades: Math.floor(totalTrades * 0.8),
          pendingTrades: Math.floor(totalTrades * 0.2),
          partialTrades: 0,
          thisMonthTrades: totalTrades,
          thisMonthPnL: totalPnL,
          lastMonthPnL: 0
        }
      };

      console.log('Dashboard Hook: Created mock dashboard data:', dashboardData);

      // Cache the data
      dashboardCache.set(cacheKey, {
        data: dashboardData,
        timestamp: Date.now()
      });

      setData(dashboardData);

    } catch (err) {
      console.error('Dashboard data fetch error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');

      // If we have cached data, use it even if stale
      const cached = dashboardCache.get(cacheKey);
      if (cached) {
        setData(cached.data);
      }
    } finally {
      setLoading(false);
    }
  }, [cacheKey, activePortfolio?.id]);

  const refetch = useCallback(() => {
    // Clear cache and refetch
    dashboardCache.delete(cacheKey);
    fetchDashboardData();
  }, [cacheKey, fetchDashboardData]);

  const refreshData = useCallback(() => {
    // Force refresh without checking cache
    dashboardCache.delete(cacheKey);
    fetchDashboardData();
  }, [cacheKey, fetchDashboardData]);

  useEffect(() => {
    console.log('Dashboard Hook: useEffect triggered, calling fetchDashboardData');
    fetchDashboardData();
  }, [activePortfolio?.id]); // Changed dependency to avoid stale closures

  return {
    data,
    loading,
    error,
    refetch,
    refreshData
  };
}

// Hook for triggering updates when trades are modified
export function useTriggerDashboardUpdate() {
  const refreshCalendarData = useCallback(() => {
    // Clear all caches
    dashboardCache.clear();

    // Trigger a custom event that components can listen to
    window.dispatchEvent(new CustomEvent('dashboard-update', {
      detail: { timestamp: Date.now() }
    }));
  }, []);

  return { triggerRefresh: refreshCalendarData };
}