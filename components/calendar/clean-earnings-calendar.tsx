'use client';

import * as React from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isToday, isSameDay, getWeek } from 'date-fns';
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

interface WeeklySummary {
  weekNumber: number;
  totalPnL: number;
  totalTrades: number;
  days: number;
  avgDaily: number;
}

interface CleanEarningsCalendarProps {
  data: DailyEarnings[];
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  className?: string;
  showWeeklySummary?: boolean;
}

export function CleanEarningsCalendar({
  data,
  selectedDate,
  onDateSelect,
  className,
  showWeeklySummary = true
}: CleanEarningsCalendarProps) {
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
    <div className={cn("bg-card border", className)}>
      {/* Calendar Header */}
      <div className="flex items-center justify-between p-6 border-b bg-muted/10">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateMonth('prev')}
          className="h-8 w-8 p-0 hover:bg-muted/50"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <h2 className="text-base font-mono font-medium text-foreground tracking-wider">
          {format(currentMonth, 'MMM yyyy').toUpperCase()}
        </h2>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateMonth('next')}
          className="h-8 w-8 p-0 hover:bg-muted/50"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Days of Week Header */}
      <div className={cn(
        "grid border-b bg-muted/10",
        showWeeklySummary ? "grid-cols-8" : "grid-cols-7"
      )}>
        {showWeeklySummary && (
          <div className="p-4 text-center border-r">
            <span className="text-xs font-mono font-medium text-muted-foreground tracking-wide">WEEK</span>
          </div>
        )}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="p-4 text-center">
            <span className="text-xs font-mono font-medium text-muted-foreground tracking-wide">
              {day.toUpperCase()}
            </span>
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div>
        {weeks.map((weekDays, weekIndex) => {
          const weekSummary = getWeekSummary(weekDays);

          return (
            <div
              key={weekIndex}
              className={cn(
                "grid border-b last:border-b-0",
                showWeeklySummary ? "grid-cols-8" : "grid-cols-7"
              )}
            >
              {/* Weekly Summary */}
              {showWeeklySummary && (
                <div className={cn(
                  "border-r bg-muted/20 p-3 min-h-[120px] flex flex-col justify-center",
                  // Subtle left border for week performance
                  weekSummary.totalPnL > 0 && "border-l-2 border-l-emerald-500/50",
                  weekSummary.totalPnL < 0 && "border-l-2 border-l-red-500/50"
                )}>
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-medium text-muted-foreground text-center">
                      W{weekSummary.weekNumber}
                    </div>
                    {weekSummary.totalPnL !== 0 && (
                      <div className="text-center space-y-2">
                        <div className={cn(
                          "text-xs font-mono font-medium",
                          weekSummary.totalPnL > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                        )}>
                          {weekSummary.totalPnL > 0 ? '+' : ''}{formatCurrency(weekSummary.totalPnL, true)}
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          {weekSummary.totalPnL > 0 ? (
                            <TrendingUp className="h-2.5 w-2.5 text-emerald-500" />
                          ) : (
                            <TrendingDown className="h-2.5 w-2.5 text-red-500" />
                          )}
                          <span className="text-xs text-muted-foreground font-mono">
                            {weekSummary.totalTrades}T • {weekSummary.days}D
                          </span>
                        </div>
                      </div>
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
                      "border-r last:border-r-0 cursor-pointer transition-all duration-300 min-h-[120px] group relative",
                      "bg-card hover:bg-muted/30",
                      // Subtle left border for win/loss indication (Web3 style)
                      hasData && dayData.netPnL > 0 && "border-l-2 border-l-emerald-500",
                      hasData && dayData.netPnL < 0 && "border-l-2 border-l-red-500",
                      // Selection and today states
                      isSelected && "ring-1 ring-primary/20 bg-primary/5 shadow-sm",
                      isTodayDate && "bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-l-2 border-l-primary",
                      !isCurrentMonth && "opacity-50",
                      // Clean hover effect
                      "hover:shadow-sm"
                    )}
                    onClick={() => isCurrentMonth && onDateSelect?.(date)}
                  >
                    {/* Content */}
                    <div className="p-3 h-full flex flex-col justify-between">
                      {/* Top section - Date and trades */}
                      <div className="flex items-center justify-between">
                        <span className={cn(
                          "text-sm font-medium",
                          isTodayDate ? "text-primary font-semibold" :
                          "text-foreground"
                        )}>
                          {format(date, 'd')}
                        </span>
                        {hasData && (
                          <span className="text-xs px-1.5 py-0.5 bg-muted border text-muted-foreground font-medium">
                            {dayData.tradesCount}
                          </span>
                        )}
                      </div>

                      {/* Bottom section - P&L info (minimal) */}
                      {hasData && dayData.netPnL !== 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className={cn(
                              "text-xs font-mono font-medium",
                              dayData.netPnL > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                            )}>
                              {dayData.netPnL > 0 ? '+' : ''}{formatCurrency(dayData.netPnL, true)}
                            </span>
                            {dayData.netPnL > 0 ? (
                              <TrendingUp className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <TrendingDown className="h-3 w-3 text-red-500" />
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {dayData.netPnL > 0 ? '+' : ''}{((dayData.netPnL / 10000) * 100).toFixed(1)}%
                          </div>
                        </div>
                      )}
                    </div>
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