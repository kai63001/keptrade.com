'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3,
  Calendar,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

export function DashboardWidgets() {
  const t = useTranslations('dashboard');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Trades Widget */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">{t('widgets.recentTrades.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { symbol: 'AAPL', type: 'BUY', amount: '$1,234', profit: '+$45.67', status: 'completed' },
              { symbol: 'TSLA', type: 'SELL', amount: '$2,100', profit: '-$12.34', status: 'pending' },
              { symbol: 'GOOGL', type: 'BUY', amount: '$890', profit: '+$23.45', status: 'completed' },
            ].map((trade, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800">
                <div className="flex items-center space-x-3">
                  <div className="font-medium">{trade.symbol}</div>
                  <Badge variant={trade.type === 'BUY' ? 'default' : 'secondary'}>
                    {trade.type === 'BUY' ? t('widgets.recentTrades.buy') : t('widgets.recentTrades.sell')}
                  </Badge>
                </div>
                <div className="text-right">
                  <div className="font-medium">{trade.amount}</div>
                  <div className={`text-sm ${trade.profit.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                    {trade.profit}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Chart Widget */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">{t('widgets.performanceChart.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center bg-neutral-50 dark:bg-neutral-800">
            <div className="text-center text-neutral-500">
              <BarChart3 className="h-12 w-12 mx-auto mb-2" />
              <p>{t('widgets.performanceChart.placeholder')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trading Calendar Widget */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">{t('widgets.tradingCalendar.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center bg-neutral-50 dark:bg-neutral-800">
            <div className="text-center text-neutral-500">
              <Calendar className="h-12 w-12 mx-auto mb-2" />
              <p>{t('widgets.tradingCalendar.placeholder')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Journal Entries Widget */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">{t('widgets.journalEntries.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { titleKey: 'marketAnalysis', timeKey: 'hoursAgo', time: '2' },
              { titleKey: 'strategyReview', timeKey: 'dayAgo', time: '1' },
              { titleKey: 'riskNotes', timeKey: 'daysAgo', time: '2' },
            ].map((entry, idx) => (
              <div key={idx} className="p-3 bg-neutral-50 dark:bg-neutral-800">
                <div className="font-medium text-sm">{t(`widgets.journalEntries.${entry.titleKey}`)}</div>
                <div className="text-xs text-neutral-500 mt-1">{entry.time} {t(`widgets.journalEntries.${entry.timeKey}`)}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}