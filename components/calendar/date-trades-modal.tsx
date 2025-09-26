'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, TrendingUp, TrendingDown, BarChart3, Loader2, AlertCircle } from 'lucide-react';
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

export function DateTradesModal({ open, onOpenChange, selectedDate }: DateTradesModalProps) {
  const router = useRouter();
  const { formatters } = useUserTimePreferencesWithFormatters();
  const [trades, setTrades] = React.useState<TradeData[]>([]);
  const [summary, setSummary] = React.useState<DailySummary | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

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
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Trades for {selectedDate ? formatters.formatDateOnly(selectedDate) : 'Selected Date'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {error && (
            <Alert className="border-destructive/50 text-destructive bg-destructive/10">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading trades...</span>
            </div>
          )}

          {!loading && !error && summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg">
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Total Trades</div>
                <div className="text-2xl font-bold">{summary.totalTrades}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Total P&L</div>
                <div className={cn(
                  "text-2xl font-bold",
                  summary.totalPnL > 0 ? "text-green-600" : 
                  summary.totalPnL < 0 ? "text-red-600" : "text-muted-foreground"
                )}>
                  {summary.totalPnL > 0 ? '+' : ''}{formatCurrency(summary.totalPnL)}
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Win Rate</div>
                <div className="text-2xl font-bold">{summary.winRate.toFixed(1)}%</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground">Avg P&L</div>
                <div className={cn(
                  "text-2xl font-bold",
                  summary.avgPnL > 0 ? "text-green-600" : 
                  summary.avgPnL < 0 ? "text-red-600" : "text-muted-foreground"
                )}>
                  {summary.avgPnL > 0 ? '+' : ''}{formatCurrency(summary.avgPnL)}
                </div>
              </div>
            </div>
          )}

          {!loading && !error && trades.length > 0 && (
            <div className="space-y-2">
              {trades.map((trade) => (
                <div 
                  key={trade.id} 
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => handleTradeClick(trade.id)}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Badge className={getTypeColor(trade.type)}>
                          {trade.type}
                        </Badge>
                        <Badge className={getStatusColor(trade.status)}>
                          {trade.status}
                        </Badge>
                      </div>
                      <div className="font-semibold text-lg">{trade.symbol}</div>
                    </div>
                    <div className={cn(
                      "text-right",
                      trade.netPnL > 0 ? "text-green-600" : 
                      trade.netPnL < 0 ? "text-red-600" : "text-muted-foreground"
                    )}>
                      <div className="font-semibold">
                        {trade.netPnL > 0 ? '+' : ''}{formatCurrency(trade.netPnL)}
                      </div>
                      <div className="text-sm opacity-75">
                        {trade.netPnL > 0 ? (
                          <TrendingUp className="h-3 w-3 inline ml-1" />
                        ) : trade.netPnL < 0 ? (
                          <TrendingDown className="h-3 w-3 inline ml-1" />
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Open Time</div>
                      <div className="font-medium">
                        {formatters.formatDetailDate(trade.openTime)}
                      </div>
                    </div>
                    {trade.closeTime && (
                      <div>
                        <div className="text-muted-foreground">Close Time</div>
                        <div className="font-medium">
                          {formatters.formatDetailDate(trade.closeTime)}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-muted-foreground">Quantity</div>
                      <div className="font-medium">
                        {trade.currentQuantity} / {trade.initialQuantity}
                      </div>
                    </div>
                    {trade.averageEntryPrice && (
                      <div>
                        <div className="text-muted-foreground">Avg Entry</div>
                        <div className="font-medium">
                          ${parseFloat(trade.averageEntryPrice).toFixed(2)}
                        </div>
                      </div>
                    )}
                    {trade.averageExitPrice && (
                      <div>
                        <div className="text-muted-foreground">Avg Exit</div>
                        <div className="font-medium">
                          ${parseFloat(trade.averageExitPrice).toFixed(2)}
                        </div>
                      </div>
                    )}
                    {trade.totalFees && parseFloat(trade.totalFees) > 0 && (
                      <div>
                        <div className="text-muted-foreground">Fees</div>
                        <div className="font-medium text-red-600">
                          -{formatCurrency(parseFloat(trade.totalFees))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && trades.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No trades found for this date</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}