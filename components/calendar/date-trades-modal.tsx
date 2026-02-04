'use client';

import * as React from 'react';
import { useRouter } from '@/i18n/navigation';
import { Calendar, TrendingUp, TrendingDown, BarChart3, AlertCircle, ArrowUpDown, Search } from 'lucide-react';
import { useUserTimePreferencesWithFormatters } from '@/hooks/useUserTimePreferences';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface TradeData {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  status: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED';
  openTime: string;
  closeTime?: string;
  initialQuantity: string;
  currentQuantity: string;
  averageEntryPrice?: string;
  averageExitPrice?: string;
  realizedPnl?: string;
  unrealizedPnl?: string;
  totalFees?: string;
  netPnL: number;
  portfolioId: string;
}

interface DailySummary {
  totalTrades: number;
  totalPnL: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  avgPnL: number;
}

interface DateTradesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date;
}

/**
 * Render a modal that displays trades for a given date with search, filters, sorting, and navigation to trade details.
 *
 * The modal fetches trades for `selectedDate`, shows a daily summary (total trades, total P&L, win rate, avg P&L),
 * and presents trades in a responsive table (desktop) or card list (mobile). Includes UI controls for searching by symbol,
 * filtering by type/status, sorting, retrying failed fetches, and clearing filters. Clicking a trade navigates to its detail
 * page and closes the modal.
 *
 * @param open - Whether the modal is open
 * @param onOpenChange - Callback invoked with the new open state; used to close the modal when navigating
 * @param selectedDate - The date for which to load and display trades; if absent, the modal shows an empty state
 * @returns The rendered DateTradesModal dialog element
 */
export function DateTradesModal({ open, onOpenChange, selectedDate }: DateTradesModalProps) {
  const router = useRouter();
  const { formatters } = useUserTimePreferencesWithFormatters();
  const [trades, setTrades] = React.useState<TradeData[]>([]);
  const [summary, setSummary] = React.useState<DailySummary | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // UI state: search, filter, sort
  const [query, setQuery] = React.useState('');
  const [filterType, setFilterType] = React.useState<'ALL' | 'BUY' | 'SELL'>('ALL');
  const [filterStatus, setFilterStatus] = React.useState<'ALL' | 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [sortBy, setSortBy] = React.useState<'pnl-desc' | 'pnl-asc' | 'open-desc' | 'open-asc'>('pnl-desc');

  const handleTradeClick = (tradeId: string) => {
    router.push(`/dashboard/trades/${tradeId}`);
    onOpenChange(false); // Close the modal when navigating
  };

  const fetchTradesForDate = React.useCallback(async (date: Date) => {
    if (!date) return;

    setLoading(true);
    setError(null);

    try {
      // Format date as YYYY-MM-DD in local timezone to avoid UTC conversion issues
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const response = await fetch(`/api/calendar/${dateStr}`);

      if (!response.ok) {
        throw new Error('Failed to fetch trades');
      }

      const data = await response.json();
      if (data.success) {
        setTrades(data.data.trades);
        setSummary(data.data.summary);
      } else {
        setError(data.error || 'Failed to fetch trades');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch trades');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (open && selectedDate) {
      fetchTradesForDate(selectedDate);
    } else {
      setTrades([]);
      setSummary(null);
      setError(null);
    }
  }, [open, selectedDate, fetchTradesForDate]);

  // Derived list after filters/search/sort
  const filteredTrades = React.useMemo(() => {
    let list = [...trades];
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((t) =>
        t.symbol.toLowerCase().includes(q)
      );
    }
    if (filterType !== 'ALL') {
      list = list.filter((t) => t.type === filterType);
    }
    if (filterStatus !== 'ALL') {
      list = list.filter((t) => t.status === filterStatus);
    }
    list.sort((a, b) => {
      switch (sortBy) {
        case 'pnl-asc':
          return a.netPnL - b.netPnL;
        case 'pnl-desc':
          return b.netPnL - a.netPnL;
        case 'open-asc':
          return new Date(a.openTime).getTime() - new Date(b.openTime).getTime();
        case 'open-desc':
          return new Date(b.openTime).getTime() - new Date(a.openTime).getTime();
        default:
          return 0;
      }
    });
    return list;
  }, [trades, query, filterType, filterStatus, sortBy]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'PARTIAL':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const getTypeColor = (type: 'BUY' | 'SELL') => {
    return type === 'BUY' 
      ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-hidden flex flex-col sm:max-w-3xl md:max-w-5xl lg:max-w-6xl xl:max-w-7xl">
        <DialogHeader className="pb-2 border-b">
          <DialogTitle className="flex items-center gap-3 text-xl">
            <Calendar className="h-6 w-6 text-primary" />
            <span className="font-semibold">
              Trades for {selectedDate ? formatters.formatDateOnly(selectedDate) : 'Selected Date'}
            </span>
          </DialogTitle>
        </DialogHeader>

        {/* Sticky toolbar */}
        <div className="sticky top-0 z-10 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search symbol..."
                className="pl-9"
              />
            </div>
            <div className="flex flex-1 justify-end gap-3">
              <Select value={filterType} onValueChange={(v) => setFilterType(v as 'ALL' | 'BUY' | 'SELL')}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="BUY">Buy</SelectItem>
                  <SelectItem value="SELL">Sell</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as 'ALL' | 'COMPLETED' | 'PARTIAL' | 'PENDING' | 'CANCELLED')}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="PARTIAL">Partial</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'pnl-desc' | 'pnl-asc' | 'open-asc' | 'open-desc')}>
                <SelectTrigger className="w-[190px]">
                  <SelectValue placeholder="Sort by">
                    <div className="flex items-center gap-2"><ArrowUpDown className="h-4 w-4" /> Sort</div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pnl-desc">P&L: High → Low</SelectItem>
                  <SelectItem value="pnl-asc">P&L: Low → High</SelectItem>
                  <SelectItem value="open-desc">Open: Newest</SelectItem>
                  <SelectItem value="open-asc">Open: Oldest</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-6 py-4">
          {error && (
            <Alert className="border-destructive/50 text-destructive bg-destructive/10">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between gap-4">
                <span>{error}</span>
                <Button size="sm" variant="outline" onClick={() => selectedDate && fetchTradesForDate(selectedDate)}>Retry</Button>
              </AlertDescription>
            </Alert>
          )}

          {loading && (
            <div className="space-y-4">
              {/* Summary skeleton */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1,2,3,4].map((i) => (
                  <div key={i} className="p-4 border rounded-xl bg-muted/20">
                    <Skeleton className="h-4 w-24 mb-3" />
                    <Skeleton className="h-8 w-32" />
                  </div>
                ))}
              </div>
              {/* Rows skeleton */}
              <div className="hidden lg:block border rounded-xl">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {['Symbol','Type','Status','Open','Close','Qty','Avg Entry','Avg Exit','Fees','Net P&L'].map((h) => (
                        <TableHead key={h}>{h}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...Array(5)].map((_,i) => (
                      <TableRow key={i}>
                        {[...Array(10)].map((__,j) => (
                          <TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="lg:hidden space-y-3">
                {[...Array(4)].map((_,i) => (
                  <div key={i} className="border rounded-xl p-4">
                    <Skeleton className="h-5 w-40 mb-3" />
                    <div className="grid grid-cols-2 gap-3">
                      {[...Array(4)].map((__,j) => (
                        <Skeleton key={j} className="h-4 w-full" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && !error && summary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 bg-gradient-to-br from-muted/20 to-muted/10 border border-border/50 rounded-xl">
              <div className="text-center p-4 bg-background/50 rounded-lg border border-border/30">
                <div className="text-sm font-medium text-muted-foreground mb-1">Total Trades</div>
                <div className="text-3xl font-bold text-foreground">{summary.totalTrades}</div>
              </div>
              <div className="text-center p-4 bg-background/50 rounded-lg border border-border/30">
                <div className="text-sm font-medium text-muted-foreground mb-1">Total P&L</div>
                <div className={cn(
                  "text-3xl font-bold",
                  summary.totalPnL > 0 ? "text-green-600 dark:text-green-400" : 
                  summary.totalPnL < 0 ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
                )}>
                  {summary.totalPnL > 0 ? '+' : ''}{formatCurrency(summary.totalPnL)}
                </div>
              </div>
              <div className="text-center p-4 bg-background/50 rounded-lg border border-border/30">
                <div className="text-sm font-medium text-muted-foreground mb-1">Win Rate</div>
                <div className="text-3xl font-bold text-foreground">{summary.winRate.toFixed(1)}%</div>
              </div>
              <div className="text-center p-4 bg-background/50 rounded-lg border border-border/30">
                <div className="text-sm font-medium text-muted-foreground mb-1">Avg P&L</div>
                <div className={cn(
                  "text-3xl font-bold",
                  summary.avgPnL > 0 ? "text-green-600 dark:text-green-400" : 
                  summary.avgPnL < 0 ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
                )}>
                  {summary.avgPnL > 0 ? '+' : ''}{formatCurrency(summary.avgPnL)}
                </div>
              </div>
            </div>
          )}

          {!loading && !error && filteredTrades.length > 0 && (
            <>
              {/* Desktop table */}
              <div className="hidden lg:block">
                <div className="border rounded-xl overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Symbol</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Open</TableHead>
                        <TableHead>Close</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Avg Entry</TableHead>
                        <TableHead>Avg Exit</TableHead>
                        <TableHead>Fees</TableHead>
                        <TableHead className="text-right">Net P&amp;L</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTrades.map((trade) => (
                        <TableRow key={trade.id} className="cursor-pointer" onClick={() => handleTradeClick(trade.id)}>
                          <TableCell className="font-semibold">{trade.symbol}</TableCell>
                          <TableCell>
                            <Badge className={cn(getTypeColor(trade.type), 'px-2 py-0.5')}>{trade.type}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={cn(getStatusColor(trade.status), 'px-2 py-0.5')}>{trade.status}</Badge>
                          </TableCell>
                          <TableCell>{formatters.formatDetailDate(trade.openTime)}</TableCell>
                          <TableCell>{trade.closeTime ? formatters.formatDetailDate(trade.closeTime) : '-'}</TableCell>
                          <TableCell>
                            {trade.currentQuantity} / {trade.initialQuantity}
                          </TableCell>
                          <TableCell>
                            {trade.averageEntryPrice ? `$${parseFloat(trade.averageEntryPrice).toFixed(2)}` : '-'}
                          </TableCell>
                          <TableCell>
                            {trade.averageExitPrice ? `$${parseFloat(trade.averageExitPrice).toFixed(2)}` : '-'}
                          </TableCell>
                          <TableCell>
                            {trade.totalFees && parseFloat(trade.totalFees) > 0 ? (
                              <span className="text-red-600 dark:text-red-400">-{formatCurrency(parseFloat(trade.totalFees))}</span>
                            ) : '-'}
                          </TableCell>
                          <TableCell className={cn(
                            'text-right font-semibold',
                            trade.netPnL > 0 ? 'text-green-600 dark:text-green-400' :
                            trade.netPnL < 0 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                          )}>
                            {trade.netPnL > 0 ? '+' : ''}{formatCurrency(trade.netPnL)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Mobile cards */}
              <div className="space-y-4 lg:hidden">
                {filteredTrades.map((trade) => (
                  <div
                    key={trade.id}
                    className="border border-border/50 rounded-xl p-5 hover:bg-muted/30 transition-all duration-200 cursor-pointer"
                    onClick={() => handleTradeClick(trade.id)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Badge className={cn(getTypeColor(trade.type), 'px-2 py-0.5')}>{trade.type}</Badge>
                        <Badge className={cn(getStatusColor(trade.status), 'px-2 py-0.5')}>{trade.status}</Badge>
                        <div className="font-semibold text-foreground">{trade.symbol}</div>
                      </div>
                      <div className={cn(
                        'text-right',
                        trade.netPnL > 0 ? 'text-green-600 dark:text-green-400' :
                        trade.netPnL < 0 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                      )}>
                        <div className="font-semibold">
                          {trade.netPnL > 0 ? '+' : ''}{formatCurrency(trade.netPnL)}
                        </div>
                        <div className="text-xs opacity-80">
                          {trade.netPnL > 0 ? (
                            <TrendingUp className="h-4 w-4 inline" />
                          ) : trade.netPnL < 0 ? (
                            <TrendingDown className="h-4 w-4 inline" />
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="p-2 bg-muted/20 rounded-lg">
                        <div className="text-xs text-muted-foreground">Open</div>
                        <div className="font-medium">{formatters.formatDetailDate(trade.openTime)}</div>
                      </div>
                      {trade.closeTime && (
                        <div className="p-2 bg-muted/20 rounded-lg">
                          <div className="text-xs text-muted-foreground">Close</div>
                          <div className="font-medium">{formatters.formatDetailDate(trade.closeTime)}</div>
                        </div>
                      )}
                      <div className="p-2 bg-muted/20 rounded-lg">
                        <div className="text-xs text-muted-foreground">Quantity</div>
                        <div className="font-medium">{trade.currentQuantity} / {trade.initialQuantity}</div>
                      </div>
                      {trade.averageEntryPrice && (
                        <div className="p-2 bg-muted/20 rounded-lg">
                          <div className="text-xs text-muted-foreground">Avg Entry</div>
                          <div className="font-medium">${parseFloat(trade.averageEntryPrice).toFixed(2)}</div>
                        </div>
                      )}
                      {trade.averageExitPrice && (
                        <div className="p-2 bg-muted/20 rounded-lg">
                          <div className="text-xs text-muted-foreground">Avg Exit</div>
                          <div className="font-medium">${parseFloat(trade.averageExitPrice).toFixed(2)}</div>
                        </div>
                      )}
                      {trade.totalFees && parseFloat(trade.totalFees) > 0 && (
                        <div className="p-2 bg-muted/20 rounded-lg">
                          <div className="text-xs text-muted-foreground">Fees</div>
                          <div className="font-medium text-red-600 dark:text-red-400">-{formatCurrency(parseFloat(trade.totalFees))}</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {!loading && !error && filteredTrades.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <BarChart3 className="h-16 w-16 mx-auto mb-6 opacity-40" />
              <p className="text-lg font-medium">No trades match your filters</p>
              <p className="text-sm mt-2 opacity-70">Adjust filters or add a new trade.</p>
              <div className="flex items-center justify-center gap-3 mt-6">
                <Button variant="outline" onClick={() => { setQuery(''); setFilterType('ALL'); setFilterStatus('ALL'); setSortBy('pnl-desc'); }}>Clear Filters</Button>
                <Button onClick={() => router.push('/dashboard/trades')}>Go to Trades</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}