'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardWidgets } from '@/components/dashboard/dashboard-widgets';

export default function DashboardPage() {
  const t = useTranslations('dashboard');

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
            {t('title')}
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            {t('welcome')}
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.totalPL')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">+$2,435</div>
            <p className="text-xs text-neutral-500">
              +12% {t('stats.fromLastMonth')}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.winRate')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">68%</div>
            <p className="text-xs text-neutral-500">
              +5% {t('stats.fromLastMonth')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.totalTrades')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">127</div>
            <p className="text-xs text-neutral-500">
              +23 {t('stats.fromLastMonth')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {t('stats.averageTrade')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$19.17</div>
            <p className="text-xs text-neutral-500">
              +$2.1 {t('stats.fromLastMonth')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Dashboard Widgets */}
      <DashboardWidgets />
    </div>
  );
}