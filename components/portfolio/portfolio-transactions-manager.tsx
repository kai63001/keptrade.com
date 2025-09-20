'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Loader2,
  PencilLine,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import type { Portfolio, PortfolioTransaction } from '@/lib/db/schema';
import { useRefreshPortfolios } from '@/store/portfolio-store';

interface PortfolioTransactionsManagerProps {
  portfolioId: string;
}

type TransactionDialogState = {
  id: string | null;
  type: PortfolioTransaction['type'];
  amount: string;
  occurredAt: string;
  title: string;
  note: string;
};

function createDialogDefaults(): TransactionDialogState {
  return {
    id: null,
    type: 'DEPOSIT',
    amount: '',
    occurredAt: toDatetimeLocalInput(new Date()),
    title: '',
    note: '',
  };
}

function formatCurrency(locale: string, currency: string, value: number | string) {
  const numeric = typeof value === 'number' ? value : parseFloat(value);
  if (!Number.isFinite(numeric)) {
    return typeof value === 'string' ? value : numeric.toFixed(2);
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).format(numeric);
  } catch {
    return numeric.toFixed(2);
  }
}

export function PortfolioTransactionsManager({ portfolioId }: PortfolioTransactionsManagerProps) {
  const locale = useLocale();
  const router = useRouter();
  const refreshPortfolios = useRefreshPortfolios();

  const tManager = useTranslations('portfolio.transactionsManager');
  const tPanel = useTranslations('portfolio.transactionsPanel');
  const tTransactions = useTranslations('portfolio.create.transactions');
  const tMessages = useTranslations('portfolio.create.messages');
  const tForm = useTranslations('portfolio.create.form');
  const tAccountTypes = useTranslations('portfolio.accountTypes');

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [transactions, setTransactions] = useState<PortfolioTransaction[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dialogState, setDialogState] = useState<TransactionDialogState>(createDialogDefaults());

  const currency = portfolio?.currency ?? 'USD';

  const netDeposit = useMemo(() => {
    return transactions.reduce((total, transaction) => {
      const amount = parseFloat(transaction.amount);
      if (!Number.isFinite(amount)) {
        return total;
      }
      return transaction.type === 'WITHDRAW' ? total - amount : total + amount;
    }, 0);
  }, [transactions]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setInitialLoading(true);
      try {
        const [portfolioResponse, transactionsResponse] = await Promise.all([
          fetch(`/api/portfolio/${portfolioId}`),
          fetch(`/api/portfolio/${portfolioId}/transactions`),
        ]);

        if (!portfolioResponse.ok) {
          throw new Error('Failed to load portfolio');
        }

        if (!transactionsResponse.ok) {
          throw new Error('Failed to load transactions');
        }

        const portfolioData = await portfolioResponse.json();
        const transactionsData = await transactionsResponse.json();

        if (!portfolioData?.success) {
          throw new Error('Portfolio not found');
        }

        if (isMounted) {
          setPortfolio(portfolioData.portfolio as Portfolio);
          setTransactions(sortTransactionsByDate(transactionsData.transactions ?? []));
        }
      } catch (error) {
        console.error('Error loading portfolio transactions:', error);
        if (isMounted) {
          toast.error(tPanel('loadError'));
        }
      } finally {
        if (isMounted) {
          setInitialLoading(false);
        }
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, [portfolioId, tMessages, tPanel]);

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setDialogState(createDialogDefaults());
    }
  };

  const handleCreate = () => {
    setDialogState(createDialogDefaults());
    setIsDialogOpen(true);
  };

  const handleEdit = (transaction: PortfolioTransaction) => {
    setDialogState({
      id: transaction.id,
      type: transaction.type,
      amount: parseFloat(transaction.amount).toString(),
      occurredAt: toDatetimeLocalInput(transaction.occurredAt),
      title: transaction.title ?? '',
      note: transaction.note ?? '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (transaction: PortfolioTransaction) => {
    if (!portfolio) {
      return;
    }

    const confirmed = window.confirm(tManager('deleteConfirm'));
    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(`/api/portfolio/${portfolio.id}/transactions?transactionId=${transaction.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || 'Failed to delete transaction');
      }

      const data = await response.json();

      setTransactions((current) => current.filter((item) => item.id !== transaction.id));
      setPortfolio((current) => (current ? { ...current, balance: data.balance } : current));
      toast.success(tMessages('transactionDeleteSuccess'));
      await refreshPortfolios();
    } catch (error) {
      console.error('Error deleting portfolio transaction:', error);
      toast.error(tMessages('transactionDeleteError'));
    }
  };

  const handleSave = async () => {
    if (!portfolio) {
      return;
    }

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
      const method = dialogState.id ? 'PATCH' : 'POST';
      const response = await fetch(`/api/portfolio/${portfolio.id}/transactions`, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transactionId: dialogState.id ?? undefined,
          type: dialogState.type,
          amount: amountValue,
          occurredAt: occurredAtDate.toISOString(),
          title: dialogState.title.trim() || undefined,
          note: dialogState.note.trim() || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || 'Failed to save transaction');
      }

      const data = await response.json();

      setTransactions((current) => {
        if (dialogState.id) {
          return sortTransactionsByDate(
            current.map((transaction) => (transaction.id === dialogState.id ? data.transaction : transaction))
          );
        }

        return sortTransactionsByDate([data.transaction, ...current]);
      });

      setPortfolio((current) => (current ? { ...current, balance: data.balance } : current));
      toast.success(
        dialogState.id ? tMessages('transactionUpdateSuccess') : tMessages('transactionCreateSuccess')
      );
      setIsDialogOpen(false);
      setDialogState(createDialogDefaults());
      await refreshPortfolios();
    } catch (error) {
      console.error('Error saving portfolio transaction:', error);
      toast.error(
        dialogState.id ? tMessages('transactionUpdateError') : tMessages('transactionCreateError')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formattedBalance = useMemo(() => {
    if (!portfolio) {
      return '—';
    }
    return formatCurrency(locale, currency, portfolio.balance);
  }, [portfolio, locale, currency]);

  const formattedNetDeposit = useMemo(() => {
    return formatCurrency(locale, currency, netDeposit);
  }, [locale, currency, netDeposit]);

  if (initialLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-neutral-500 dark:text-neutral-400">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          {tPanel('loading')}
        </div>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
          {tMessages('transactionCreateError')}
        </p>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {tManager('back')}
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-8">
      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="text-2xl font-semibold text-neutral-900 dark:text-white">
              {tManager('title')}
            </CardTitle>
            <p className="text-neutral-500 dark:text-neutral-400">
              {tManager('subtitle', { name: portfolio.name })}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href={`/${locale}/dashboard/portfolio`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                {tManager('back')}
              </Link>
            </Button>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              {tManager('addButton')}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <SummaryTile label={tTransactions('netDeposit')} value={formattedNetDeposit} />
            <SummaryTile label={tPanel('balanceLabel')} value={formattedBalance} />
            <SummaryTile
              label={tForm('accountTypeLabel')}
              value={tAccountTypes(portfolio.accountType as Parameters<typeof tAccountTypes>[0])}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-20 text-center">
              <div className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
                {tManager('emptyTitle')}
              </div>
              <p className="max-w-md text-sm text-neutral-600 dark:text-neutral-400">
                {tManager('emptyDescription')}
              </p>
              <Button onClick={handleCreate}>
                <Plus className="mr-2 h-4 w-4" />
                {tManager('addButton')}
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tManager('table.index')}</TableHead>
                  <TableHead>{tManager('table.type')}</TableHead>
                  <TableHead>{tManager('table.amount')}</TableHead>
                  <TableHead>{tManager('table.date')}</TableHead>
                  <TableHead>{tManager('table.title')}</TableHead>
                  <TableHead>{tManager('table.note')}</TableHead>
                  <TableHead className="text-right">{tManager('table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction, index) => {
                  const formattedAmount = formatCurrency(locale, currency, transaction.amount);

                  return (
                    <TableRow key={transaction.id ?? `${transaction.occurredAt}-${index}`}>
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
                            ? tManager('table.deposit')
                            : tManager('table.withdraw')}
                        </Badge>
                      </TableCell>
                      <TableCell>{formattedAmount}</TableCell>
                      <TableCell>
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(transaction.occurredAt))}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {transaction.title ?? '—'}
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate">
                        {transaction.note ?? '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(transaction)}
                          >
                            <PencilLine className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-rose-500 hover:text-rose-600"
                            onClick={() => handleDelete(transaction)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dialogState.id ? tTransactions('dialog.titleEdit') : tTransactions('dialog.titleCreate')}
            </DialogTitle>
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
              <Label htmlFor="manager-transaction-amount">{tTransactions('dialog.amount')}</Label>
              <Input
                id="manager-transaction-amount"
                type="number"
                min="0"
                step="0.01"
                value={dialogState.amount}
                onChange={(event) => setDialogState((state) => ({ ...state, amount: event.target.value }))}
                placeholder={tTransactions('dialog.amountPlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="manager-transaction-date">{tTransactions('dialog.occurredAt')}</Label>
              <Input
                id="manager-transaction-date"
                type="datetime-local"
                value={dialogState.occurredAt}
                onChange={(event) => setDialogState((state) => ({ ...state, occurredAt: event.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="manager-transaction-title">{tTransactions('dialog.title')}</Label>
              <Input
                id="manager-transaction-title"
                value={dialogState.title}
                onChange={(event) => setDialogState((state) => ({ ...state, title: event.target.value }))}
                placeholder={tTransactions('dialog.titlePlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="manager-transaction-note">{tTransactions('dialog.note')}</Label>
              <Textarea
                id="manager-transaction-note"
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
              <Button type="button" onClick={handleSave} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {tManager('updating')}
                  </>
                ) : (
                  dialogState.id ? tManager('editButton') : tTransactions('dialog.save')
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
      <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">{label}</p>
      <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">{value}</p>
    </div>
  );
}
