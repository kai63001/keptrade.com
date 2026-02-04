'use client';

import { useMemo, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Loader2,
  PencilLine,
  Plus,
  Trash2,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCreatePortfolio } from '@/store/portfolio-store';
import { portfolioColorOptions } from '@/lib/portfolio-colors';
import type { PortfolioTransaction } from '@/lib/db/schema';
import { sortTransactionsByDate, toDatetimeLocalInput } from '@/lib/portfolio-transaction-helpers';
import { usePortfolioLimits } from '@/hooks/usePortfolioLimits';
import { UpgradeModal } from '@/components/ui/upgrade-modal';

type AccountType = 'DEMO' | 'LIVE' | 'FUNDED_ACCOUNT' | 'PERSONAL';
type TransactionType = PortfolioTransaction['type'];

type TransactionDraft = {
  id: string;
  type: TransactionType;
  amount: number;
  occurredAt: string;
  title?: string;
  note?: string;
};

type TransactionDialogState = {
  id: string | null;
  type: TransactionType;
  amount: string;
  occurredAt: string;
  title: string;
  note: string;
};

const defaultAccountType: AccountType = 'PERSONAL';
const defaultCurrency = 'USD';
const defaultColor = 'blue';

const dialogDefaults: TransactionDialogState = {
  id: null,
  type: 'DEPOSIT',
  amount: '',
  occurredAt: toDatetimeLocalInput(new Date()),
  title: '',
  note: '',
};

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

/**
 * Render the portfolio creation form with fields for details, color, account type, currency, and a transaction list.
 *
 * The component manages transaction creation/editing via an inline dialog, enforces portfolio limits (showing an upgrade modal when needed), validates inputs, submits the payload to create a portfolio, and navigates back to the portfolio list on cancel or successful creation.
 *
 * @returns A React element representing the portfolio creation UI and its dialogs.
 */
export function CreatePortfolioForm() {
  const t = useTranslations('portfolio.create');
  const tAccountTypes = useTranslations('portfolio.accountTypes');
  const tCurrencies = useTranslations('portfolio.currencies');
  const router = useRouter();
  const locale = useLocale();
  const createPortfolio = useCreatePortfolio();
  const { data: portfolioLimits } = usePortfolioLimits();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [accountType, setAccountType] = useState<AccountType>(defaultAccountType);
  const [currency, setCurrency] = useState(defaultCurrency);
  const [color, setColor] = useState(defaultColor);
  const [transactions, setTransactions] = useState<TransactionDraft[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogState, setDialogState] = useState<TransactionDialogState>(dialogDefaults);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const sortedTransactions = useMemo(() => sortTransactionsByDate(transactions), [transactions]);

  const netDeposit = useMemo(() => {
    return transactions.reduce((total, transaction) => {
      return transaction.type === 'WITHDRAW' ? total - transaction.amount : total + transaction.amount;
    }, 0);
  }, [transactions]);

  const formattedNetDeposit = useMemo(() => {
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
      }).format(netDeposit || 0);
    } catch {
      return netDeposit.toFixed(2);
    }
  }, [currency, netDeposit, locale]);

  const accountTypeOptions = useMemo(
    () => [
      { value: 'PERSONAL', label: tAccountTypes('PERSONAL') },
      { value: 'LIVE', label: tAccountTypes('LIVE') },
      { value: 'DEMO', label: tAccountTypes('DEMO') },
      { value: 'FUNDED_ACCOUNT', label: tAccountTypes('FUNDED_ACCOUNT') },
    ],
    [tAccountTypes]
  );

  const currencyOptions = useMemo(
    () => [
      { value: 'USD', label: tCurrencies('USD') },
      { value: 'EUR', label: tCurrencies('EUR') },
      { value: 'GBP', label: tCurrencies('GBP') },
      { value: 'THB', label: tCurrencies('THB') },
    ],
    [tCurrencies]
  );

  const openCreateTransactionDialog = () => {
    setDialogState({ ...dialogDefaults, occurredAt: toDatetimeLocalInput(new Date()) });
    setDialogOpen(true);
  };

  const openEditTransactionDialog = (transactionId: string) => {
    const transaction = transactions.find((item) => item.id === transactionId);
    if (!transaction) {
      return;
    }

    setDialogState({
      id: transaction.id,
      type: transaction.type,
      amount: transaction.amount.toString(),
      occurredAt: toDatetimeLocalInput(transaction.occurredAt),
      title: transaction.title ?? '',
      note: transaction.note ?? '',
    });
    setDialogOpen(true);
  };

  const handleTransactionSave = () => {
    const amountValue = parseFloat(dialogState.amount);
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      toast.error(t('messages.invalidAmount'));
      return;
    }

    const occurredAtDate = new Date(dialogState.occurredAt);
    if (Number.isNaN(occurredAtDate.getTime())) {
      toast.error(t('messages.invalidDate'));
      return;
    }

    const sanitized: TransactionDraft = {
      id: dialogState.id ?? createId(),
      type: dialogState.type,
      amount: Number(amountValue.toFixed(2)),
      occurredAt: occurredAtDate.toISOString(),
      title: dialogState.title.trim() || undefined,
      note: dialogState.note.trim() || undefined,
    };

    setTransactions((current) => {
      const list = dialogState.id
        ? current.map((transaction) => (transaction.id === sanitized.id ? sanitized : transaction))
        : [...current, sanitized];
      return sortTransactionsByDate(list);
    });

    setDialogOpen(false);
  };

  const handleTransactionDelete = (transactionId: string) => {
    setTransactions((current) => current.filter((transaction) => transaction.id !== transactionId));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error(t('messages.nameRequired'));
      return;
    }

    // Check portfolio limits before creating
    if (portfolioLimits && !portfolioLimits.canCreate) {
      setUpgradeModalOpen(true);
      return;
    }

    setIsSaving(true);
    try {
      await createPortfolio({
        name: name.trim(),
        description: description.trim() ? description.trim() : undefined,
        accountType,
        currency,
        color,
        transactions: transactions.map((transaction) => ({
          type: transaction.type,
          amount: transaction.amount,
          occurredAt: transaction.occurredAt,
          title: transaction.title,
          note: transaction.note,
        })),
      });

      toast.success(t('messages.createSuccess'));
      router.push('/dashboard/portfolio');
    } catch (error) {
      console.error(error);
      toast.error(t('messages.createError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    router.push('/dashboard/portfolio');
  };

  return (
    <div className="space-y-6">
      <Button
        type="button"
        variant="ghost"
        className="-ml-2 w-fit"
        onClick={handleCancel}
        disabled={isSaving}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        {t('navigation.back')}
      </Button>

      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 dark:text-white">
          {t('title')}
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">{t('subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl font-semibold text-neutral-900 dark:text-white">
              {t('form.details')}
            </CardTitle>
            <CardDescription>{t('form.detailsHint')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="portfolio-name">{t('form.nameLabel')}</Label>
              <Input
                id="portfolio-name"
                placeholder={t('form.namePlaceholder')}
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={isSaving}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="portfolio-description">{t('form.descriptionLabel')}</Label>
              <Textarea
                id="portfolio-description"
                placeholder={t('form.descriptionPlaceholder')}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={isSaving}
                rows={4}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>{t('form.accountTypeLabel')}</Label>
                <Select
                  value={accountType}
                  onValueChange={(value) => setAccountType(value as AccountType)}
                  disabled={isSaving}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {accountTypeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t('form.currencyLabel')}</Label>
                <Select
                  value={currency}
                  onValueChange={(value) => setCurrency(value)}
                  disabled={isSaving}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {currencyOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>{t('form.colorLabel')}</Label>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    {t('form.colorHelper')}
                  </p>
                </div>
                <Info className="h-4 w-4 text-neutral-400" />
              </div>
              <div className="flex flex-wrap gap-2">
                {portfolioColorOptions.map((option) => {
                  const isSelected = color === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full border transition-all',
                        isSelected
                          ? 'border-primary ring-2 ring-primary/40'
                          : 'border-transparent hover:border-neutral-300 dark:hover:border-neutral-600'
                      )}
                      onClick={() => setColor(option.value)}
                      disabled={isSaving}
                    >
                      <span
                        className="h-8 w-8 rounded-full"
                        style={{ backgroundColor: option.hex }}
                      />
                      <span className="sr-only">{option.value}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-neutral-900 dark:text-white">
                {t('transactions.title')}
              </CardTitle>
              <CardDescription>{t('transactions.description')}</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                {t('transactions.netDeposit')}: <span className="font-semibold">{formattedNetDeposit}</span>
              </div>
              <Button type="button" onClick={openCreateTransactionDialog} disabled={isSaving}>
                <Plus className="mr-2 h-4 w-4" />
                {t('transactions.addButton')}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {sortedTransactions.length === 0 ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-200 py-10 text-center dark:border-neutral-800">
                <div className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  {t('transactions.emptyTitle')}
                </div>
                <p className="max-w-sm text-sm text-neutral-600 dark:text-neutral-400">
                  {t('transactions.emptyDescription')}
                </p>
                <Button type="button" variant="outline" onClick={openCreateTransactionDialog} disabled={isSaving}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('transactions.addButton')}
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">{t('transactions.table.index')}</TableHead>
                    <TableHead>{t('transactions.table.type')}</TableHead>
                    <TableHead>{t('transactions.table.amount')}</TableHead>
                    <TableHead>{t('transactions.table.date')}</TableHead>
                    <TableHead>{t('transactions.table.title')}</TableHead>
                    <TableHead className="text-right">{t('transactions.table.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedTransactions.map((transaction, index) => (
                    <TableRow key={transaction.id}>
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
                            ? t('transactions.table.deposit')
                            : t('transactions.table.withdraw')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Intl.NumberFormat(locale, {
                          style: 'currency',
                          currency,
                        }).format(transaction.amount)}
                      </TableCell>
                      <TableCell>
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(transaction.occurredAt))}
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate">
                        {transaction.title ?? '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditTransactionDialog(transaction.id)}
                            disabled={isSaving}
                            className="h-8 w-8"
                          >
                            <PencilLine className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleTransactionDelete(transaction.id)}
                            disabled={isSaving}
                            className="h-8 w-8 text-rose-500 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Portfolio Limits Info */}
        {portfolioLimits && (
          <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-blue-900 dark:text-blue-100">
                    Portfolio Limit
                  </h4>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    {portfolioLimits.isUnlimited
                      ? 'You can create unlimited portfolios'
                      : `${portfolioLimits.currentCount} of ${portfolioLimits.maxAllowed} portfolios used`
                    }
                  </p>
                </div>
                {!portfolioLimits.canCreate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setUpgradeModalOpen(true)}
                    className="border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900"
                  >
                    Upgrade Plan
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
            {t('actions.cancel')}
          </Button>
          <Button type="submit" disabled={isSaving || !name.trim()}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('actions.creating')}
              </>
            ) : (
              t('actions.create')
            )}
          </Button>
        </div>
      </form>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dialogState.id ? t('transactions.dialog.titleEdit') : t('transactions.dialog.titleCreate')}
            </DialogTitle>
            <DialogDescription>{t('transactions.dialog.description')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t('transactions.dialog.type')}</Label>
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
                  {t('transactions.dialog.deposit')}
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
                  {t('transactions.dialog.withdraw')}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="transaction-amount">{t('transactions.dialog.amount')}</Label>
              <Input
                id="transaction-amount"
                type="number"
                min="0"
                step="0.01"
                value={dialogState.amount}
                onChange={(event) => setDialogState((state) => ({ ...state, amount: event.target.value }))}
                placeholder={t('transactions.dialog.amountPlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transaction-date">{t('transactions.dialog.occurredAt')}</Label>
              <Input
                id="transaction-date"
                type="datetime-local"
                value={dialogState.occurredAt}
                onChange={(event) => setDialogState((state) => ({ ...state, occurredAt: event.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transaction-title">{t('transactions.dialog.title')}</Label>
              <Input
                id="transaction-title"
                value={dialogState.title}
                onChange={(event) => setDialogState((state) => ({ ...state, title: event.target.value }))}
                placeholder={t('transactions.dialog.titlePlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transaction-note">{t('transactions.dialog.note')}</Label>
              <Textarea
                id="transaction-note"
                value={dialogState.note}
                onChange={(event) => setDialogState((state) => ({ ...state, note: event.target.value }))}
                placeholder={t('transactions.dialog.notePlaceholder')}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('transactions.dialog.cancel')}
              </Button>
              <Button type="button" onClick={handleTransactionSave}>
                {t('transactions.dialog.save')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upgrade Modal */}
      <UpgradeModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
        feature="unlimited-portfolios"
        customMessage={portfolioLimits?.upgradeMessage}
        currentPlan={portfolioLimits?.planType}
      />
    </div>
  );
}