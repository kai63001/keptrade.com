'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, BarChart3, Calendar } from 'lucide-react';
import { RealEarningsCalendar } from '@/components/calendar/real-earnings-calendar';

export function DashboardWidgets() {
  const t = useTranslations('dashboard');
  const [selectedDate, setSelectedDate] = React.useState<Date>();

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Trades */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
            <span className="text-foreground">{t('widgets.recentTrades.title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-muted/50 border">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="font-medium text-foreground">EURUSD</p>
                    <p className="text-sm text-muted-foreground">
                      {t('widgets.recentTrades.buy')} • {t('widgets.recentTrades.completed')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-green-700 dark:text-green-400">+$127.50</p>
                  <p className="text-sm text-muted-foreground">2h ago</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Chart Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-muted-foreground" />
            <span className="text-foreground">{t('widgets.performanceChart.title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-32 bg-muted/30 border border-dashed flex items-center justify-center">
            <p className="text-muted-foreground text-sm">
              {t('widgets.performanceChart.placeholder')}
            </p>
          </div>
        </CardContent>
      </Card>


      {/* Journal Entries */}
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">{t('widgets.journalEntries.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="p-3 bg-muted/50 border">
              <p className="font-medium text-foreground">{t('widgets.journalEntries.marketAnalysis')}</p>
              <p className="text-sm text-muted-foreground">2 {t('widgets.journalEntries.hoursAgo')}</p>
            </div>
            <div className="p-3 bg-muted/50 border">
              <p className="font-medium text-foreground">{t('widgets.journalEntries.strategyReview')}</p>
              <p className="text-sm text-muted-foreground">1 {t('widgets.journalEntries.dayAgo')}</p>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}