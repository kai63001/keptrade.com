'use client';

import * as React from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isSameDay } from 'date-fns';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DailyEarnings {
  date: Date;
  profit: number;
  loss: number;
  netPnL: number;
  tradesCount: number;
}

interface EarningsCalendarProps {
  data: DailyEarnings[];
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  className?: string;
}

export function EarningsCalendar({
  data,
  selectedDate,
  onDateSelect,
  className
}: EarningsCalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get the first day of the week for proper grid alignment
  const firstDayOfWeek = monthStart.getDay();
  const emptyDays = Array.from({ length: firstDayOfWeek }, (_, i) => i);

  const getDayData = (date: Date) => {
    return data.find(d => isSameDay(d.date, date));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getPerformanceColor = (netPnL: number) => {
    if (netPnL > 0) return 'text-green-600 bg-green-50 border-green-200';
    if (netPnL < 0) return 'text-red-600 bg-red-50 border-red-200';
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
          className="h-8 w-8 p-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateMonth('next')}
          className="h-8 w-8 p-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Days of Week Header */}
      <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="p-3 text-center">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              {day}
            </span>
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7">
        {/* Empty cells for days before month start */}
        {emptyDays.map((day) => (
          <div key={`empty-${day}`} className="h-24 border-r border-b border-gray-100 dark:border-gray-700" />
        ))}

        {/* Month days */}
        {monthDays.map((date) => {
          const dayData = getDayData(date);
          const isSelected = selectedDate && isSameDay(date, selectedDate);
          const isTodayDate = isToday(date);
          const hasData = !!dayData;

          return (
            <div
              key={date.toISOString()}
              className={cn(
                "h-24 border-r border-b border-gray-100 dark:border-gray-700 p-1 cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50",
                isSelected && "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-600",
                isTodayDate && "ring-2 ring-blue-500 ring-inset"
              )}
              onClick={() => onDateSelect?.(date)}
            >
              {/* Date number */}
              <div className="flex items-center justify-between mb-1">
                <span className={cn(
                  "text-sm font-medium",
                  isTodayDate ? "text-blue-600 dark:text-blue-400" : "text-gray-900 dark:text-gray-100"
                )}>
                  {format(date, 'd')}
                </span>
                {hasData && dayData.tradesCount > 0 && (
                  <span className="text-xs px-1 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 font-medium">
                    {dayData.tradesCount}
                  </span>
                )}
              </div>

              {/* Earnings display */}
              {hasData && dayData.netPnL !== 0 && (
                <div className="space-y-1">
                  <div className={cn(
                    "text-xs px-1.5 py-0.5 border font-medium flex items-center gap-1",
                    getPerformanceColor(dayData.netPnL)
                  )}>
                    {dayData.netPnL > 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    <span className="truncate">
                      {formatCurrency(Math.abs(dayData.netPnL))}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}