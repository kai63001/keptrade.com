'use client';

import { Link } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

/**
 * Renders a localized 404 "Not Found" page that links back to the dashboard.
 *
 * Uses translations from the `notFound` namespace for the title, message, and button label.
 *
 * @returns The component's React element representing the styled not-found UI.
 */
export default function LocaleNotFound() {
  const t = useTranslations('notFound');

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 flex items-center justify-center">
      <div className="text-center px-4">
        <div className="mb-8">
          <h1 className="text-9xl font-light text-neutral-900 dark:text-white mb-6">
            404
          </h1>
          <h2 className="text-2xl font-medium text-neutral-700 dark:text-neutral-300 mb-4">
            {t('title')}
          </h2>
          <p className="text-neutral-500 dark:text-neutral-400 text-lg max-w-md mx-auto leading-relaxed">
            {t('message')}
          </p>
        </div>
        
        <Link href="/dashboard">
          <Button 
            variant="outline" 
            className="px-8 py-3 text-base font-medium border-neutral-300 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-900"
          >
            {t('goHome')}
          </Button>
        </Link>
      </div>
    </div>
  );
}