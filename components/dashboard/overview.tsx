'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign, Activity } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActivePortfolio } from '@/store/portfolio-store';

const getStats = () => [
  {
    titleKey: 'stats.totalPL',
    value: '$12,543.67',
    change: '+12.5%',
    trend: 'up',
    icon: DollarSign,
  },
  {
    titleKey: 'stats.winRate',
    value: '78.4%',
    change: '+2.1%',
    trend: 'up',
    icon: TrendingUp,
  },
  {
    titleKey: 'stats.totalTrades',
    value: '247',
    change: '+15',
    trend: 'up',
    icon: Activity,
  },
  {
    titleKey: 'stats.averageTrade',
    value: '$50.78',
    change: '-1.2%',
    trend: 'down',
    icon: TrendingDown,
  },
];

export function DashboardOverview() {
  const t = useTranslations('dashboard');
  const activePortfolio = useActivePortfolio();
  const stats = getStats();

  if (!activePortfolio) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
              No Portfolio Selected
            </CardTitle>
            <DollarSign className="h-4 w-4 text-neutral-600 dark:text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-neutral-900 dark:text-white">
              $0.00
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Create a portfolio to start tracking
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.titleKey} className="relative overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                {t(stat.titleKey)}
              </CardTitle>
              <Icon className="h-4 w-4 text-neutral-600 dark:text-neutral-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-neutral-900 dark:text-white">
                {stat.value}
              </div>
              <p className={`text-xs flex items-center mt-1 ${
                stat.trend === 'up' 
                  ? 'text-green-600 dark:text-green-400' 
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {stat.trend === 'up' ? (
                  <TrendingUp className="h-3 w-3 mr-1" />
                ) : (
                  <TrendingDown className="h-3 w-3 mr-1" />
                )}
                {stat.change} {t('stats.fromLastMonth')}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}