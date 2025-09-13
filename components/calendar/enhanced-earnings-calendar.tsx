'use client';

import * as React from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isToday, isSameDay, getWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DailyEarnings {
  date: Date;
  profit: number;
  loss: number;
  netPnL: number;
  tradesCount: number;
}

interface WeeklySummary {
  weekNumber: number;
  totalPnL: number;
  totalTrades: number;
  days: number;
  avgDaily: number;
}

interface EnhancedEarningsCalendarProps {
  data: DailyEarnings[];
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  className?: string;
  showWeeklySummary?: boolean;
}

export function EnhancedEarningsCalendar({
  data,
  selectedDate,
  onDateSelect,
  className,
  showWeeklySummary = true
}: EnhancedEarningsCalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  // Get full weeks that intersect with the month
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Group days by week
  const weeks = React.useMemo(() => {
    const weeksArray: Date[][] = [];
    for (let i = 0; i < calendarDays.length; i += 7) {
      weeksArray.push(calendarDays.slice(i, i + 7));
    }
    return weeksArray;
  }, [calendarDays]);

  const getDayData = (date: Date) => {
    return data.find(d => isSameDay(d.date, date));
  };

  const getWeekSummary = (weekDays: Date[]): WeeklySummary => {
    const weekData = weekDays
      .filter(date => isSameMonth(date, currentMonth))
      .map(date => getDayData(date))
      .filter(Boolean);

    const totalPnL = weekData.reduce((sum, day) => sum + (day?.netPnL || 0), 0);
    const totalTrades = weekData.reduce((sum, day) => sum + (day?.tradesCount || 0), 0);
    const daysWithData = weekData.filter(day => day && day.tradesCount > 0).length;
    const avgDaily = daysWithData > 0 ? totalPnL / daysWithData : 0;

    return {
      weekNumber: getWeek(weekDays[0]),
      totalPnL,
      totalTrades,
      days: daysWithData,
      avgDaily
    };
  };

  const formatCurrency = (amount: number, compact = false) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: compact ? 0 : 2,
      maximumFractionDigits: 2,
      notation: compact && Math.abs(amount) >= 1000 ? 'compact' : 'standard'
    }).format(amount);
  };

  const getPerformanceColor = (netPnL: number, intensity: 'light' | 'medium' | 'strong' = 'medium') => {
    if (netPnL > 0) {
      switch (intensity) {
        case 'light': return 'text-green-700 bg-green-50 border-green-200';
        case 'strong': return 'text-white bg-green-600 border-green-600';
        default: return 'text-green-600 bg-green-100 border-green-300';
      }
    }
    if (netPnL < 0) {
      switch (intensity) {
        case 'light': return 'text-red-700 bg-red-50 border-red-200';
        case 'strong': return 'text-white bg-red-600 border-red-600';
        default: return 'text-red-600 bg-red-100 border-red-300';
      }
    }
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  return (
    <div className={cn("bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700", className)}>
      {/* Calendar Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateMonth('prev')}
          className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {format(currentMonth, 'MMMM yyyy')}
          </h2>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateMonth('next')}
          className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Days of Week Header */}
      <div className={cn(
        "grid border-b border-gray-200 dark:border-gray-700",
        showWeeklySummary ? "grid-cols-8" : "grid-cols-7"
      )}>
        {showWeeklySummary && (
          <div className="p-3 text-center border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Week</span>
          </div>
        )}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="p-3 text-center">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              {day}
            </span>
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="space-y-0">
        {weeks.map((weekDays, weekIndex) => {
          const weekSummary = getWeekSummary(weekDays);

          return (
            <div
              key={weekIndex}
              className={cn(
                "grid border-b border-gray-100 dark:border-gray-700 last:border-b-0",
                showWeeklySummary ? "grid-cols-8" : "grid-cols-7"
              )}
            >
              {/* Weekly Summary */}
              {showWeeklySummary && (
                <div className="border-r border-gray-200 dark:border-gray-700 p-2 bg-gray-50 dark:bg-gray-700/30 min-h-[100px] flex flex-col justify-center">
                  <div className="text-center space-y-1">
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      Week {weekSummary.weekNumber}
                    </div>
                    {weekSummary.totalPnL !== 0 && (
                      <>
                        <div className={cn(
                          "text-xs px-2 py-1 font-semibold border",
                          getPerformanceColor(weekSummary.totalPnL, 'strong')
                        )}>
                          {weekSummary.totalPnL > 0 ? '+' : ''}{formatCurrency(weekSummary.totalPnL, true)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {weekSummary.days} days
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Week Days */}
              {weekDays.map((date) => {
                const dayData = getDayData(date);
                const isSelected = selectedDate && isSameDay(date, selectedDate);
                const isTodayDate = isToday(date);
                const hasData = !!dayData && dayData.tradesCount > 0;
                const isCurrentMonth = isSameMonth(date, currentMonth);

                return (
                  <div
                    key={date.toISOString()}
                    className={cn(
                      "border-r border-gray-100 dark:border-gray-700 p-2 cursor-pointer transition-all hover:bg-gray-50 dark:hover:bg-gray-700/50 min-h-[100px] last:border-r-0",
                      isSelected && "bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-300 dark:ring-blue-600",
                      isTodayDate && "ring-2 ring-blue-500 ring-inset",
                      !isCurrentMonth && "opacity-40 bg-gray-25 dark:bg-gray-800/50"
                    )}
                    onClick={() => isCurrentMonth && onDateSelect?.(date)}
                  >
                    {/* Date number */}
                    <div className="flex items-center justify-between mb-2">
                      <span className={cn(
                        "text-sm font-semibold",
                        isTodayDate ? "text-blue-600 dark:text-blue-400" :
                        isCurrentMonth ? "text-gray-900 dark:text-gray-100" :
                        "text-gray-400 dark:text-gray-600"
                      )}>
                        {format(date, 'd')}
                      </span>
                      {hasData && (
                        <span className="text-xs px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-medium">
                          {dayData.tradesCount}
                        </span>
                      )}
                    </div>

                    {/* Earnings display */}
                    {hasData && dayData.netPnL !== 0 && (
                      <div className="space-y-1">
                        <div className={cn(
                          "text-xs px-2 py-1 border font-semibold flex items-center gap-1 w-full justify-between",
                          getPerformanceColor(dayData.netPnL, 'medium')
                        )}>
                          <span className="flex items-center gap-1">
                            {dayData.netPnL > 0 ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : (
                              <TrendingDown className="h-3 w-3" />
                            )}
                            {dayData.netPnL > 0 ? '+' : ''}{formatCurrency(dayData.netPnL, true)}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                          {dayData.netPnL > 0 ? '+' : ''}{((dayData.netPnL / 10000) * 100).toFixed(2)}%
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}