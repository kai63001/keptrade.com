"use client";

import { useState } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Plus, Trash2, MoreVertical } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getPortfolioColorHex } from '@/lib/portfolio-colors';
import { useActivePortfolio, usePortfolios, useSwitchPortfolio, useDeletePortfolio } from '@/store/portfolio-store';
import { cn } from '@/lib/utils';
import { PortfolioTransactionsPanel } from '@/components/portfolio/portfolio-transactions-panel';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatCurrency } from '@/lib/currency-format';

function formatBalance(amount: string, currency: string) {
  return formatCurrency(amount, currency);
}

/**
 * Render the portfolio management page with a list of portfolios and controls to create, switch, manage, and delete them.
 *
 * The page displays an empty state when no portfolios exist, a responsive grid of portfolio cards when present,
 * and the PortfolioTransactionsPanel. Each card shows portfolio details (name, account type, balance, creation date),
 * indicates the active portfolio, and exposes actions for managing or deleting the portfolio.
 *
 * @returns A React element representing the portfolio management UI
 */
export default function PortfolioPage() {
  const t = useTranslations('portfolio.manage');
  const createT = useTranslations('portfolio.create');
  const tAccountTypes = useTranslations('portfolio.accountTypes');
  const tPanel = useTranslations('portfolio.transactionsPanel');
  const locale = useLocale();
  const portfolios = usePortfolios();
  const activePortfolio = useActivePortfolio();
  const switchPortfolio = useSwitchPortfolio();
  const deletePortfolio = useDeletePortfolio();
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const createHref = '/dashboard/portfolio/create';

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

  const handleDelete = async (portfolioId: string, name: string) => {
    if (!window.confirm(t('deleteConfirm'))) {
      return;
    }

    setDeletingId(portfolioId);
    try {
      await deletePortfolio(portfolioId);
      toast.success(`${name} removed`);
    } catch (error) {
      console.error('Error deleting portfolio:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete portfolio');
    } finally {
      setDeletingId(null);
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
            const manageHref = `/dashboard/portfolio/${portfolio.id}/transactions`;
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
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-neutral-500 hover:text-neutral-700"
                        onClick={(event) => event.stopPropagation()}
                        onPointerDown={(event) => event.stopPropagation()}
                      >
                        <MoreVertical className="h-4 w-4" />
                        <span className="sr-only">Actions</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={4} onClick={(event) => event.stopPropagation()}>
                      <DropdownMenuItem
                        onSelect={(event) => {
                          event.preventDefault();
                          router.push(manageHref);
                        }}
                      >
                        {tPanel('manageButton')}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600 focus:text-red-600"
                        disabled={deletingId === portfolio.id}
                        onSelect={async (event) => {
                          event.preventDefault();
                          await handleDelete(portfolio.id, portfolio.name);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        {t('delete')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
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
                  <div className="pt-4">
                    {isActive ? (
                      <Badge className="bg-primary/10 text-primary" variant="outline">
                        {t('currentPortfolio')}
                      </Badge>
                    ) : (
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        {t('setCurrent')}
                      </span>
                    )}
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