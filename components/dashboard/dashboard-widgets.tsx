'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, BarChart3, Calendar } from 'lucide-react';

export function DashboardWidgets() {
  const t = useTranslations('dashboard');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Trades */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {t('widgets.recentTrades.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-900 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="font-medium">EURUSD</p>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                      {t('widgets.recentTrades.buy')} • {t('widgets.recentTrades.completed')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-green-600">+$127.50</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">2h ago</p>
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
            <BarChart3 className="h-5 w-5" />
            {t('widgets.performanceChart.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-32 bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-center">
            <p className="text-neutral-500 dark:text-neutral-400">
              {t('widgets.performanceChart.placeholder')}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Trading Calendar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {t('widgets.tradingCalendar.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-32 bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-center">
            <p className="text-neutral-500 dark:text-neutral-400">
              {t('widgets.tradingCalendar.placeholder')}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Journal Entries */}
      <Card>
        <CardHeader>
          <CardTitle>{t('widgets.journalEntries.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="p-3 bg-neutral-50 dark:bg-neutral-900 rounded-lg">
              <p className="font-medium">{t('widgets.journalEntries.marketAnalysis')}</p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">2 {t('widgets.journalEntries.hoursAgo')}</p>
            </div>
            <div className="p-3 bg-neutral-50 dark:bg-neutral-900 rounded-lg">
              <p className="font-medium">{t('widgets.journalEntries.strategyReview')}</p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">1 {t('widgets.journalEntries.dayAgo')}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}