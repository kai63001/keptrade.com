'use client';

import { useTranslations } from 'next-intl';
import { RealDashboardWidgets } from '@/components/dashboard/real-dashboard-widgets';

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

      {/* Real Dashboard with All Data */}
      <RealDashboardWidgets />
    </div>
  );
}