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
      <div className="flex items-center justify-between p-4 border-b">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigateMonth('prev')}
          className="h-8 w-8 p-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <h2 className="text-lg font-semibold text-foreground">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigateMonth('next')}
          className="h-8 w-8 p-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Days of Week Header */}
      <div className={cn(
        "grid border-b bg-muted/20",
        showWeeklySummary ? "grid-cols-8" : "grid-cols-7"
      )}>
        {showWeeklySummary && (
          <div className="p-3 text-center border-r">
            <span className="text-xs font-medium text-muted-foreground">Week</span>
          </div>
        )}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="p-3 text-center">
            <span className="text-xs font-medium text-muted-foreground">
              {day}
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
                <div className="border-r bg-muted/10 p-3 min-h-[100px] flex flex-col justify-center">
                  <div className="text-center space-y-2">
                    <div className="text-xs font-medium text-muted-foreground">
                      W{weekSummary.weekNumber}
                    </div>
                    {weekSummary.totalPnL !== 0 && (
                      <>
                        <div className={cn(
                          "text-xs px-2 py-1 font-medium border-0 bg-background",
                          weekSummary.totalPnL > 0
                            ? "text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950"
                            : "text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950"
                        )}>
                          {weekSummary.totalPnL > 0 ? '+' : ''}{formatCurrency(weekSummary.totalPnL, true)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {weekSummary.days}d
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
                      "border-r last:border-r-0 p-3 cursor-pointer transition-all hover:bg-muted/50 min-h-[100px]",
                      isSelected && "bg-primary/10 ring-1 ring-primary/20",
                      isTodayDate && "ring-1 ring-primary/50",
                      !isCurrentMonth && "opacity-40 bg-muted/5"
                    )}
                    onClick={() => isCurrentMonth && onDateSelect?.(date)}
                  >
                    {/* Date number */}
                    <div className="flex items-center justify-between mb-2">
                      <span className={cn(
                        "text-sm font-medium",
                        isTodayDate ? "text-primary font-semibold" :
                        isCurrentMonth ? "text-foreground" :
                        "text-muted-foreground"
                      )}>
                        {format(date, 'd')}
                      </span>
                      {hasData && (
                        <span className="text-xs px-1.5 py-0.5 bg-secondary text-secondary-foreground font-medium">
                          {dayData.tradesCount}
                        </span>
                      )}
                    </div>

                    {/* Earnings display */}
                    {hasData && dayData.netPnL !== 0 && (
                      <div className="space-y-1.5">
                        <div className={cn(
                          "text-xs px-2 py-1 font-medium flex items-center gap-1.5 border-0",
                          dayData.netPnL > 0
                            ? "text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950"
                            : "text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950"
                        )}>
                          {dayData.netPnL > 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          <span>
                            {dayData.netPnL > 0 ? '+' : ''}{formatCurrency(dayData.netPnL, true)}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground text-center">
                          {dayData.netPnL > 0 ? '+' : ''}{((dayData.netPnL / 10000) * 100).toFixed(1)}%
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