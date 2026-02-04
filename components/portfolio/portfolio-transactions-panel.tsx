'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Plus, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toDatetimeLocalInput, sortTransactionsByDate } from '@/lib/portfolio-transaction-helpers';
import type { PortfolioTransaction } from '@/lib/db/schema';
import { useActivePortfolio, useRefreshPortfolios } from '@/store/portfolio-store';

function createDialogDefaults(): TransactionDialogState {
  return {
    type: 'DEPOSIT',
    amount: '',
    occurredAt: toDatetimeLocalInput(new Date()),
    title: '',
    note: '',
  };
}

type TransactionDialogState = {
  type: PortfolioTransaction['type'];
  amount: string;
  occurredAt: string;
  title: string;
  note: string;
};

/**
 * Render the portfolio transactions panel with a transaction list, net deposit and balance metadata, and a dialog to create new transactions.
 *
 * The component fetches and displays transactions for the active portfolio, shows loading and empty states, formats dates and currency using the current locale, provides controls to open a create-transaction dialog (with type, amount, date, title, and note), validates and submits new transactions, and surfaces success/error feedback.
 *
 * @returns The JSX element representing the portfolio transactions panel.
 */
export function PortfolioTransactionsPanel() {
  const locale = useLocale();
  const activePortfolio = useActivePortfolio();
  const refreshPortfolios = useRefreshPortfolios();

  const tPanel = useTranslations('portfolio.transactionsPanel');
  const tTransactions = useTranslations('portfolio.create.transactions');
  const tMessages = useTranslations('portfolio.create.messages');

  const [transactions, setTransactions] = useState<PortfolioTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dialogState, setDialogState] = useState<TransactionDialogState>(createDialogDefaults);

  const currency = activePortfolio?.currency ?? 'USD';

  useEffect(() => {
    let isMounted = true;

    if (!activePortfolio?.id) {
      setTransactions([]);
      setIsLoading(false);
      return undefined;
    }

    const portfolioId = activePortfolio.id;

    async function loadTransactions() {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/portfolio/${portfolioId}/transactions`);
        if (!response.ok) {
          throw new Error('Failed to load transactions');
        }

        const data = await response.json();
        if (isMounted) {
          setTransactions(sortTransactionsByDate(data.transactions ?? []));
        }
      } catch (error) {
        console.error('Error fetching portfolio transactions:', error);
        if (isMounted) {
          toast.error(tPanel('loadError'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadTransactions();

    return () => {
      isMounted = false;
    };
  }, [activePortfolio?.id, tPanel]);

  const netDeposit = useMemo(() => {
    if (transactions.length === 0) {
      return activePortfolio ? parseFloat(activePortfolio.balance) || 0 : 0;
    }

    return transactions.reduce((total, transaction) => {
      const amount = parseFloat(transaction.amount);
      if (!Number.isFinite(amount)) {
        return total;
      }

      return transaction.type === 'WITHDRAW' ? total - amount : total + amount;
    }, 0);
  }, [transactions, activePortfolio]);

  const formattedNetDeposit = useMemo(() => {
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
      }).format(netDeposit || 0);
    } catch {
      return netDeposit.toFixed(2);
    }
  }, [currency, locale, netDeposit]);

  const formattedBalance = useMemo(() => {
    if (!activePortfolio) {
      return '—';
    }

    const amount = parseFloat(activePortfolio.balance);
    if (!Number.isFinite(amount)) {
      return activePortfolio.balance;
    }

    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
      }).format(amount);
    } catch {
      return activePortfolio.balance;
    }
  }, [activePortfolio, currency, locale]);

  const handleAddClick = () => {
    setDialogState(createDialogDefaults());
    setIsDialogOpen(true);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setDialogState(createDialogDefaults());
    }
  };

  const handleSaveTransaction = async () => {
    if (!activePortfolio) {
      return;
    }

    const portfolioId = activePortfolio.id;

    const amountValue = parseFloat(dialogState.amount);

    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      toast.error(tMessages('invalidAmount'));
      return;
    }

    const occurredAtDate = new Date(dialogState.occurredAt);
    if (Number.isNaN(occurredAtDate.getTime())) {
      toast.error(tMessages('invalidDate'));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/portfolio/${portfolioId}/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: dialogState.type,
          amount: amountValue,
          occurredAt: occurredAtDate.toISOString(),
          title: dialogState.title.trim() || undefined,
          note: dialogState.note.trim() || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || 'Failed to create transaction');
      }

      const data = await response.json();
      setTransactions((current) => sortTransactionsByDate([data.transaction, ...current]));
      toast.success(tMessages('transactionCreateSuccess'));
      setIsDialogOpen(false);
      setDialogState(createDialogDefaults());
      await refreshPortfolios();
    } catch (error) {
      console.error('Error creating portfolio transaction:', error);
      toast.error(tMessages('transactionCreateError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderContent = () => {
    if (!activePortfolio) {
      return (
        <div className="flex min-h-[180px] items-center justify-center text-sm text-neutral-500 dark:text-neutral-400">
          {tPanel('selectPortfolio')}
        </div>
      );
    }

    if (isLoading) {
      return (
        <div className="flex min-h-[180px] items-center justify-center gap-2 text-neutral-500 dark:text-neutral-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          {tPanel('loading')}
        </div>
      );
    }

    if (transactions.length === 0) {
      return (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-200 py-10 text-center dark:border-neutral-800">
          <div className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
            {tTransactions('emptyTitle')}
          </div>
          <p className="max-w-sm text-sm text-neutral-600 dark:text-neutral-400">
            {tTransactions('emptyDescription')}
          </p>
          <Button type="button" variant="outline" onClick={handleAddClick}>
            <Plus className="mr-2 h-4 w-4" />
            {tTransactions('addButton')}
          </Button>
        </div>
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">{tTransactions('table.index')}</TableHead>
            <TableHead>{tTransactions('table.type')}</TableHead>
            <TableHead>{tTransactions('table.amount')}</TableHead>
            <TableHead>{tTransactions('table.date')}</TableHead>
            <TableHead>{tTransactions('table.title')}</TableHead>
            <TableHead>{tPanel('notesColumn')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((transaction, index) => {
            const amount = parseFloat(transaction.amount);
            const formattedAmount = Number.isFinite(amount)
              ? (() => {
                  try {
                    return new Intl.NumberFormat(locale, {
                      style: 'currency',
                      currency,
                    }).format(amount);
                  } catch {
                    return transaction.amount;
                  }
                })()
              : transaction.amount;

            return (
              <TableRow key={transaction.id || `${transaction.occurredAt}-${index}`}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>
                  <Badge
                    variant={transaction.type === 'DEPOSIT' ? 'default' : 'secondary'}
                    className={cn(
                      'px-2 py-1 text-xs font-medium',
                      transaction.type === 'DEPOSIT'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    )}
                  >
                    {transaction.type === 'DEPOSIT'
                      ? tTransactions('table.deposit')
                      : tTransactions('table.withdraw')}
                  </Badge>
                </TableCell>
                <TableCell>{formattedAmount}</TableCell>
                <TableCell>
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(transaction.occurredAt))}
                </TableCell>
                <TableCell className="max-w-[180px] truncate">
                  {transaction.title ?? '—'}
                </TableCell>
                <TableCell className="max-w-[220px] truncate">
                  {transaction.note ?? '—'}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-xl font-semibold text-neutral-900 dark:text-white">
            {tPanel('title')}
          </CardTitle>
          <CardDescription>
            {activePortfolio ? tPanel('subtitle', { name: activePortfolio.name }) : tPanel('subtitleDefault')}
          </CardDescription>
          {activePortfolio && (
            <div className="flex flex-col gap-1 pt-2 text-sm text-neutral-500 dark:text-neutral-400 md:flex-row md:items-center md:gap-4 md:pt-0">
              <span>
                {tTransactions('netDeposit')}: <span className="font-medium text-neutral-900 dark:text-neutral-100">{formattedNetDeposit}</span>
              </span>
              <span>
                {tPanel('balanceLabel')}: <span className="font-medium text-neutral-900 dark:text-neutral-100">{formattedBalance}</span>
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!activePortfolio}
            asChild={!!activePortfolio}
          >
            {activePortfolio ? (
              <Link href={`/dashboard/portfolio/${activePortfolio.id}/transactions`}>
                {tPanel('manageButton')}
              </Link>
            ) : (
              <span>{tPanel('manageButton')}</span>
            )}
          </Button>
          <Button type="button" onClick={handleAddClick} disabled={!activePortfolio}>
            <Plus className="mr-2 h-4 w-4" />
            {tTransactions('addButton')}
          </Button>
        </div>
      </CardHeader>
      <CardContent>{renderContent()}</CardContent>

      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{tTransactions('dialog.titleCreate')}</DialogTitle>
            <DialogDescription>{tTransactions('dialog.description')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{tTransactions('dialog.type')}</Label>
              <div className="inline-flex rounded-lg border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-neutral-900/60">
                <button
                  type="button"
                  className={cn(
                    'flex-1 rounded-md px-3 py-2 text-sm font-medium transition',
                    dialogState.type === 'DEPOSIT'
                      ? 'bg-white shadow-sm dark:bg-neutral-800'
                      : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
                  )}
                  onClick={() => setDialogState((state) => ({ ...state, type: 'DEPOSIT' }))}
                >
                  {tTransactions('dialog.deposit')}
                </button>
                <button
                  type="button"
                  className={cn(
                    'flex-1 rounded-md px-3 py-2 text-sm font-medium transition',
                    dialogState.type === 'WITHDRAW'
                      ? 'bg-white shadow-sm dark:bg-neutral-800'
                      : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
                  )}
                  onClick={() => setDialogState((state) => ({ ...state, type: 'WITHDRAW' }))}
                >
                  {tTransactions('dialog.withdraw')}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="portfolio-transaction-amount">{tTransactions('dialog.amount')}</Label>
              <Input
                id="portfolio-transaction-amount"
                type="number"
                min="0"
                step="0.01"
                value={dialogState.amount}
                onChange={(event) => setDialogState((state) => ({ ...state, amount: event.target.value }))}
                placeholder={tTransactions('dialog.amountPlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="portfolio-transaction-date">{tTransactions('dialog.occurredAt')}</Label>
              <Input
                id="portfolio-transaction-date"
                type="datetime-local"
                value={dialogState.occurredAt}
                onChange={(event) => setDialogState((state) => ({ ...state, occurredAt: event.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="portfolio-transaction-title">{tTransactions('dialog.title')}</Label>
              <Input
                id="portfolio-transaction-title"
                value={dialogState.title}
                onChange={(event) => setDialogState((state) => ({ ...state, title: event.target.value }))}
                placeholder={tTransactions('dialog.titlePlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="portfolio-transaction-note">{tTransactions('dialog.note')}</Label>
              <Textarea
                id="portfolio-transaction-note"
                value={dialogState.note}
                onChange={(event) => setDialogState((state) => ({ ...state, note: event.target.value }))}
                placeholder={tTransactions('dialog.notePlaceholder')}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => handleDialogOpenChange(false)} disabled={isSubmitting}>
                {tTransactions('dialog.cancel')}
              </Button>
              <Button type="button" onClick={handleSaveTransaction} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {tPanel('saving')}
                  </>
                ) : (
                  tTransactions('dialog.save')
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}