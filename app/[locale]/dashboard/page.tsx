import { DashboardOverview } from '@/components/dashboard/overview';
import { DashboardWidgets } from '@/components/dashboard/widgets';
import { getTranslations } from 'next-intl/server';

export default async function DashboardPage() {
  const t = await getTranslations('dashboard');
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">{t('title')}</h1>
        <p className="text-neutral-600 dark:text-neutral-400 mt-2">
          {t('welcome')}
        </p>
      </div>
      
      <DashboardOverview />
      <DashboardWidgets />
    </div>
  );
}