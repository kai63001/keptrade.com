'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getPortfolioColorHex } from '@/lib/portfolio-colors';
import { useActivePortfolio, usePortfolios, useSwitchPortfolio } from '@/store/portfolio-store';
import { cn } from '@/lib/utils';
import { PortfolioTransactionsPanel } from '@/components/portfolio/portfolio-transactions-panel';

function formatBalance(amount: string, currency: string) {
  const numeric = Number.parseFloat(amount);
  if (!Number.isFinite(numeric)) {
    return amount;
  }
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
    }).format(numeric);
  } catch {
    return numeric.toFixed(2);
  }
}

export default function PortfolioPage() {
  const t = useTranslations('portfolio.manage');
  const createT = useTranslations('portfolio.create');
  const tAccountTypes = useTranslations('portfolio.accountTypes');
  const tPanel = useTranslations('portfolio.transactionsPanel');
  const locale = useLocale();
  const portfolios = usePortfolios();
  const activePortfolio = useActivePortfolio();
  const switchPortfolio = useSwitchPortfolio();

  const createHref = `/${locale}/dashboard/portfolio/create`;

  const handleSwitch = async (portfolioId: string) => {
    if (portfolioId === activePortfolio?.id) {
      return;
    }
    await switchPortfolio(portfolioId);
  };

  const handleCardKeyDown = async (
    event: React.KeyboardEvent<HTMLDivElement>,
    portfolioId: string
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      await handleSwitch(portfolioId);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-neutral-900 dark:text-white">{t('title')}</h1>
          <p className="text-neutral-600 dark:text-neutral-400">{t('subtitle')}</p>
        </div>
        <Button asChild>
          <Link href={createHref}>
            <Plus className="mr-2 h-4 w-4" />
            {createT('actions.create')}
          </Link>
        </Button>
      </div>

      {portfolios.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
            <div className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
              {t('noPortfolios')}
            </div>
            <p className="max-w-md text-sm text-neutral-600 dark:text-neutral-400">
              {t('noPortfoliosDescription')}
            </p>
            <Button asChild>
              <Link href={createHref}>
                <Plus className="mr-2 h-4 w-4" />
                {t('createPortfolio')}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {portfolios.map((portfolio) => {
            const isActive = activePortfolio?.id === portfolio.id;
            const colorHex = getPortfolioColorHex(portfolio.color);
            const manageHref = `/${locale}/dashboard/portfolio/${portfolio.id}/transactions`;
            return (
              <Card
                key={portfolio.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSwitch(portfolio.id)}
                onKeyDown={(event) => handleCardKeyDown(event, portfolio.id)}
                aria-pressed={isActive}
                className={cn(
                  'transition-shadow focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                  isActive
                    ? 'border-primary shadow-md dark:border-primary/70'
                    : 'hover:shadow-lg cursor-pointer'
                )}
              >
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: colorHex }}
                    />
                    <CardTitle className="text-lg font-semibold text-neutral-900 dark:text-white">
                      {portfolio.name}
                    </CardTitle>
                  </div>
                  {isActive && (
                    <span className="text-xs font-medium uppercase text-primary">
                      {t('currentPortfolio')}
                    </span>
                  )}
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
                  <div className="flex items-center justify-between">
                    <span>{t('accountType')}</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {tAccountTypes(portfolio.accountType as Parameters<typeof tAccountTypes>[0])}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t('balance')}</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {formatBalance(portfolio.balance, portfolio.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t('created')}</span>
                    <span>
                      {new Intl.DateTimeFormat(locale, {
                        dateStyle: 'medium',
                      }).format(new Date(portfolio.createdAt))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-4">
                    {isActive ? (
                      <Badge className="bg-primary/10 text-primary" variant="outline">
                        {t('currentPortfolio')}
                      </Badge>
                    ) : (
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        {t('setCurrent')}
                      </span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Link href={manageHref}>{tPanel('manageButton')}</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <PortfolioTransactionsPanel />
    </div>
  );
}
