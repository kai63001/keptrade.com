'use client';

import { useTranslations, useLocale } from 'next-intl';

export function DebugTranslations() {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <div className="fixed top-4 right-4 bg-black bg-opacity-75 text-white p-4 rounded z-50 text-sm">
      <div><strong>Debug Info:</strong></div>
      <div>Current Locale: {locale}</div>
      <div>Hero Title: &quot;{t('hero.title')}&quot;</div>
      <div>Nav Login: &quot;{t('nav.login')}&quot;</div>
      <div>Hero Badge: &quot;{t('hero.badge')}&quot;</div>
    </div>
  );
}