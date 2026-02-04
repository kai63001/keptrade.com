'use client';

import * as React from 'react';
import { useState, useCallback } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useLocale } from 'next-intl';
import { useUserTimePreferencesWithFormatters } from '@/hooks/useUserTimePreferences';
import {
  Filter,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  TrendingUp,
  TrendingDown,
  Clock,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useActivePortfolio } from '@/store/portfolio-store';
import { CloseTradeModal } from './close-trade-modal';
import { formatCurrency } from '@/lib/currency-format';

interface Trade {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  initialQuantity: string;
  currentQuantity: string;
  averageEntryPrice: string | null;
  averageExitPrice: string | null;
  realizedPnl: string | null;
  unrealizedPnl: string | null;
  totalFees: string | null;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'PARTIAL';
  openTime: string;
  closeTime: string | null;
  portfolioName?: string;
  stopLoss: string | null;
  tags: string | null;
  manualCloses?: Array<{
    id: string;
    price: string;
    quantity: string;
    executionTime: string;
  }>;
  takeProfitLevels?: Array<{
    id: string;
    isHit: boolean;
  }>;
  derivedStatus?: 'PENDING' | 'TP' | 'SL' | 'MANUAL' | 'BREAKEVEN' | 'MULTIPLE';
  netPnl?: number;
}

type TradeStatus = 'ALL' | 'PENDING' | 'TP' | 'SL' | 'MANUAL' | 'BREAKEVEN' | 'MULTIPLE';
type TradeType = 'ALL' | 'BUY' | 'SELL';
type SortField = 'openTime' | 'symbol' | 'pnl' | 'quantity';
type SortOrder = 'asc' | 'desc';

const ITEMS_PER_PAGE = 10;

interface PaginationMeta {
  page: number;
  perPage: number;
  totalPages: number;
  totalItems: number;
}

interface TradesListProps {
  onTradeUpdate?: () => void;
}

/**
 * Render a paginated, searchable, and filterable list of trades with sorting, status/type filters, and an integrated close-trade modal.
 *
 * The component fetches trades for the active portfolio, displays them in a table with P&L and status badges, provides pagination and row/action controls (view and close), and refreshes the list after modal-driven updates.
 *
 * @param onTradeUpdate - Optional callback invoked after a trade is updated or the close-trade modal is closed.
 * @returns A React element that renders the trades list UI.
 */
export function TradesList({ onTradeUpdate }: TradesListProps = {}) {
  const router = useRouter();
  const locale = useLocale();
  
  // User timezone preferences
  const { formatters } = useUserTimePreferencesWithFormatters();
  
  // State management
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtering and pagination
  const [statusFilter, setStatusFilter] = useState<TradeStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<TradeType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>('openTime');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    perPage: ITEMS_PER_PAGE,
    totalPages: 1,
    totalItems: 0,
  });
  
  // Modals
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
  const [closeModalOpen, setCloseModalOpen] = useState(false);

  const activePortfolio = useActivePortfolio();

  // Fetch trades
  const fetchTrades = useCallback(async (pageToFetch: number) => {
    if (!activePortfolio?.id) return;

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        portfolioId: activePortfolio.id,
        page: pageToFetch.toString(),
        perPage: ITEMS_PER_PAGE.toString(),
        status: statusFilter,
        type: typeFilter,
        sortField,
        sortOrder,
      });

      if (searchQuery) {
        params.set('search', searchQuery);
      }

      const response = await fetch(`/api/trades?${params.toString()}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch trades: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch trades');
      }

      setTrades(result.trades || []);
      if (result.pagination) {
        setPagination(result.pagination);
        if (result.pagination.page !== pageToFetch) {
          setCurrentPage(result.pagination.page);
        }
      } else {
        setPagination(prev => ({ ...prev, page: pageToFetch, totalItems: result.trades?.length ?? 0, totalPages: 1 }));
        setCurrentPage(pageToFetch);
      }
    } catch (err) {
      console.error('Error fetching trades:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch trades');
    } finally {
      setLoading(false);
    }
  }, [activePortfolio?.id, statusFilter, typeFilter, searchQuery, sortField, sortOrder]);

  // Initial load
  React.useEffect(() => {
    fetchTrades(currentPage);
  }, [fetchTrades, currentPage]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [activePortfolio?.id]);

  // Filter and sort trades

  // Get status badge - Now with intelligent detection of close type including multiple events
  const getStatusBadge = (trade: Trade) => {
    const status = trade.derivedStatus ?? trade.status;

    switch (status) {
      case 'PENDING':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'TP':
        return <Badge variant="default" className="bg-green-600"><TrendingUp className="w-3 h-3 mr-1" />TP Hit</Badge>;
      case 'SL':
        return <Badge variant="destructive"><TrendingDown className="w-3 h-3 mr-1" />SL Hit</Badge>;
      case 'MANUAL':
        return <Badge variant="outline" className="border-blue-600 text-blue-600"><X className="w-3 h-3 mr-1" />Manual Close</Badge>;
      case 'BREAKEVEN':
        return <Badge variant="secondary" className="bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">≈ Breakeven</Badge>;
      case 'MULTIPLE':
        return <Badge variant="outline" className="border-orange-500 text-orange-600 dark:border-orange-400 dark:text-orange-400"><Activity className="w-3 h-3 mr-1" />Multiple Events</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Get P&L display
  const getPnLDisplay = (trade: Trade) => {
    const netPnL = typeof trade.netPnl === 'number'
      ? trade.netPnl
      : (parseFloat(trade.realizedPnl || trade.unrealizedPnl || '0') - parseFloat(trade.totalFees || '0'));

    if (netPnL === 0) return <span className="text-muted-foreground">{formatCurrency('0')}</span>;

    return (
      <span className={netPnL > 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
        {netPnL > 0 ? '+' : ''}{formatCurrency(netPnL.toString())}
      </span>
    );
  };

  // Handle trade actions
  const handleViewTrade = (tradeId: string) => {
    router.push(`/dashboard/trades/${tradeId}`);
  };


  const handleCloseTrade = (tradeId: string) => {
    setSelectedTradeId(tradeId);
    setCloseModalOpen(true);
  };

  const handleModalClose = () => {
    setSelectedTradeId(null);
    setCloseModalOpen(false);
    fetchTrades(currentPage); // Refresh trades after any changes
    onTradeUpdate?.(); // Notify parent component
  };

  const startItem = pagination.totalItems === 0 ? 0 : (currentPage - 1) * pagination.perPage + 1;
  const endItem = pagination.totalItems === 0 ? 0 : Math.min(currentPage * pagination.perPage, pagination.totalItems);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading trades...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={() => fetchTrades(currentPage)}>Try Again</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Trades</CardTitle>
            <div className="flex items-center gap-4 flex-wrap">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search trades..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10 w-[200px]"
                />
              </div>
              
              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={(value: TradeStatus) => {
                setStatusFilter(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-[120px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="TP">TP Hit</SelectItem>
                  <SelectItem value="SL">SL Hit</SelectItem>
                  <SelectItem value="MANUAL">Manual Close</SelectItem>
                  <SelectItem value="BREAKEVEN">Breakeven</SelectItem>
                </SelectContent>
              </Select>

              {/* Type Filter */}
              <Select value={typeFilter} onValueChange={(value: TradeType) => {
                setTypeFilter(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-[100px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="BUY">BUY</SelectItem>
                  <SelectItem value="SELL">SELL</SelectItem>
                </SelectContent>
              </Select>

              {/* Sort */}
              <Select value={`${sortField}-${sortOrder}`} onValueChange={(value) => {
                const [field, order] = value.split('-') as [SortField, SortOrder];
                setSortField(field);
                setSortOrder(order);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openTime-desc">Newest First</SelectItem>
                  <SelectItem value="openTime-asc">Oldest First</SelectItem>
                  <SelectItem value="symbol-asc">Symbol A-Z</SelectItem>
                  <SelectItem value="symbol-desc">Symbol Z-A</SelectItem>
                  <SelectItem value="pnl-desc">Highest P&L</SelectItem>
                  <SelectItem value="pnl-asc">Lowest P&L</SelectItem>
                  <SelectItem value="quantity-desc">Largest Size</SelectItem>
                  <SelectItem value="quantity-asc">Smallest Size</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {trades.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {pagination.totalItems === 0
                  ? (statusFilter === 'ALL' && !searchQuery ? 'No trades found' : 'No trades match your filters')
                  : 'No trades on this page'}
              </p>
            </div>
          ) : (
            <>
              {/* Trades Table */}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Symbol</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Entry Price</TableHead>
                    <TableHead>Fees</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>P&L</TableHead>
                    <TableHead>Open Time</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trades.map((trade) => (
                    <TableRow 
                      key={trade.id} 
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleViewTrade(trade.id)}
                    >
                      <TableCell className="font-medium">{trade.symbol}</TableCell>
                      <TableCell>
                        <Badge variant={trade.type === 'BUY' ? 'default' : 'secondary'}>
                          {trade.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {trade.initialQuantity && !isNaN(parseFloat(trade.initialQuantity)) ? parseFloat(trade.initialQuantity).toString() : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {trade.averageEntryPrice && !isNaN(parseFloat(trade.averageEntryPrice)) ? formatCurrency(trade.averageEntryPrice) : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {trade.totalFees && parseFloat(trade.totalFees) > 0 ? formatCurrency(trade.totalFees) : '-'}
                      </TableCell>
                      <TableCell>{getStatusBadge(trade)}</TableCell>
                      <TableCell>{getPnLDisplay(trade)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatters.formatTradeDate(trade.openTime)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewTrade(trade.id);
                            }}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          
                          {/* {trade.status === 'PENDING' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCloseTrade(trade.id);
                              }}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          )} */}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-muted-foreground">
                    Showing {startItem} to {endItem} of {pagination.totalItems} trades
                  </p>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Previous
                    </Button>
                    
                    <div className="flex items-center gap-1">
                      {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(page => (
                        <Button
                          key={page}
                          variant={page === currentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      ))}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(pagination.totalPages, prev + 1))}
                      disabled={currentPage === pagination.totalPages}
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      {selectedTradeId && (
        <CloseTradeModal
          tradeId={selectedTradeId}
          open={closeModalOpen}
          onOpenChange={setCloseModalOpen}
          onClose={handleModalClose}
        />
      )}
    </>
  );
}