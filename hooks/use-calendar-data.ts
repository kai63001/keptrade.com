'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { useActivePortfolio } from '@/store/portfolio-store';

export interface CalendarDayData {
  date: Date;
  profit: number;
  loss: number;
  netPnL: number;
  tradesCount: number;
}

export interface CalendarMetadata {
  totalDays: number;
  totalTrades: number;
  totalPnL: number;
  winningDays: number;
  losingDays: number;
}

interface UseCalendarDataReturn {
  data: CalendarDayData[];
  meta: CalendarMetadata | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

// Cache for storing calendar data
const calendarCache = new Map<string, {
  data: CalendarDayData[];
  meta: CalendarMetadata;
  timestamp: number;
}>();

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

export function useCalendarData(currentMonth: Date): UseCalendarDataReturn {
  const [data, setData] = useState<CalendarDayData[]>([]);
  const [meta, setMeta] = useState<CalendarMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activePortfolio = useActivePortfolio();

  // Generate cache key
  const cacheKey = useMemo(() => {
    const monthStr = format(currentMonth, 'yyyy-MM');
    return `${monthStr}-${activePortfolio?.id || 'no-portfolio'}`;
  }, [currentMonth, activePortfolio?.id]);

  // Date range for the current month
  const dateRange = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return {
      startDate: format(start, 'yyyy-MM-dd'),
      endDate: format(end, 'yyyy-MM-dd')
    };
  }, [currentMonth]);

  const fetchCalendarData = useCallback(async () => {
    // Check cache first
    const cached = calendarCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
      setData(cached.data);
      setMeta(cached.meta);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });

      if (activePortfolio?.id) {
        params.append('portfolioId', activePortfolio.id);
      }

      const response = await fetch(`/api/calendar?${params.toString()}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch calendar data: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch calendar data');
      }

      // Convert date strings back to Date objects
      type ApiCalendarDay = {
        date: string;
        profit: number;
        loss: number;
        netPnL: number;
        tradesCount: number;
      };

      const calendarData: CalendarDayData[] = (result.data as ApiCalendarDay[]).map((day) => ({
        ...day,
        date: new Date(day.date)
      }));

      // Cache the data
      calendarCache.set(cacheKey, {
        data: calendarData,
        meta: result.meta,
        timestamp: Date.now()
      });

      setData(calendarData);
      setMeta(result.meta);

    } catch (err) {
      console.error('Calendar data fetch error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');

      // If we have cached data, use it even if stale
      const cached = calendarCache.get(cacheKey);
      if (cached) {
        setData(cached.data);
        setMeta(cached.meta);
      }
    } finally {
      setLoading(false);
    }
  }, [activePortfolio?.id, cacheKey, dateRange.endDate, dateRange.startDate]);

  const refetch = () => {
    // Clear cache for this key and refetch
    calendarCache.delete(cacheKey);
    fetchCalendarData();
  };

  useEffect(() => {
    fetchCalendarData();
  }, [fetchCalendarData]);

  // Listen for real-time updates
  useEffect(() => {
    const handleDashboardUpdate = () => {
      // Clear cache and refetch when dashboard is updated
      calendarCache.delete(cacheKey);
      fetchCalendarData();
    };

    window.addEventListener('dashboard-update', handleDashboardUpdate);
    return () => {
      window.removeEventListener('dashboard-update', handleDashboardUpdate);
    };
  }, [cacheKey, fetchCalendarData]);

  return {
    data,
    meta,
    loading,
    error,
    refetch
  };
}

// Utility hook for getting summary statistics
export function useCalendarStats(data: CalendarDayData[]) {
  return useMemo(() => {
    if (!data.length) {
      return {
        totalDays: 0,
        totalTrades: 0,
        totalPnL: 0,
        winningDays: 0,
        losingDays: 0,
        winRate: 0,
        averageDailyPnL: 0,
        bestDay: null as CalendarDayData | null,
        worstDay: null as CalendarDayData | null,
        avgTradesPerDay: 0,
      };
    }

    const activeDays = data.filter(day => day.tradesCount > 0);
    const totalTrades = data.reduce((sum, day) => sum + day.tradesCount, 0);
    const totalPnL = data.reduce((sum, day) => sum + day.netPnL, 0);
    const winningDays = data.filter(day => day.netPnL > 0).length;
    const losingDays = data.filter(day => day.netPnL < 0).length;

    const bestDay = data.reduce((best, day) =>
      !best || day.netPnL > best.netPnL ? day : best, null as CalendarDayData | null);

    const worstDay = data.reduce((worst, day) =>
      !worst || day.netPnL < worst.netPnL ? day : worst, null as CalendarDayData | null);

    return {
      totalDays: activeDays.length,
      totalTrades,
      totalPnL,
      winningDays,
      losingDays,
      winRate: activeDays.length > 0 ? (winningDays / activeDays.length) * 100 : 0,
      averageDailyPnL: activeDays.length > 0 ? totalPnL / activeDays.length : 0,
      bestDay,
      worstDay,
      avgTradesPerDay: activeDays.length > 0 ? totalTrades / activeDays.length : 0,
    };
  }, [data]);
}
