'use client';

import * as React from 'react';
import { useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { format } from 'date-fns';
import {
  Filter, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  X,
  TrendingUp,
  TrendingDown,
  Clock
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
  notes: string | null;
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
}

type TradeStatus = 'ALL' | 'PENDING' | 'TP' | 'SL' | 'MANUAL';
type TradeType = 'ALL' | 'BUY' | 'SELL';
type SortField = 'openTime' | 'symbol' | 'pnl' | 'quantity';
type SortOrder = 'asc' | 'desc';

const ITEMS_PER_PAGE = 10;

interface TradesListProps {
  onTradeUpdate?: () => void;
}

export function TradesList({ onTradeUpdate }: TradesListProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split('/')[1]; // Extract locale from pathname
  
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
  
  // Modals
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
  const [closeModalOpen, setCloseModalOpen] = useState(false);

  const activePortfolio = useActivePortfolio();

  // Fetch trades
  const fetchTrades = useCallback(async () => {
    if (!activePortfolio?.id) return;

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        portfolioId: activePortfolio.id
      });

      const response = await fetch(`/api/trades?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch trades: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch trades');
      }

      setTrades(result.trades || []);
    } catch (err) {
      console.error('Error fetching trades:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch trades');
    } finally {
      setLoading(false);
    }
  }, [activePortfolio?.id]);

  // Initial load
  React.useEffect(() => {
    fetchTrades();
  }, [fetchTrades]);

  // Filter and sort trades
  const filteredTrades = React.useMemo(() => {
    let filtered = trades;

    // Status filter
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(trade => {
        switch (statusFilter) {
          case 'PENDING':
            return trade.status === 'PENDING';
          case 'TP':
            return trade.status === 'COMPLETED';
          case 'SL':
            return trade.status === 'CANCELLED';
          case 'MANUAL':
            return trade.status === 'PARTIAL';
          default:
            return true;
        }
      });
    }

    // Type filter
    if (typeFilter !== 'ALL') {
      filtered = filtered.filter(trade => trade.type === typeFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(trade =>
        trade.symbol.toLowerCase().includes(query) ||
        trade.notes?.toLowerCase().includes(query) ||
        (trade.portfolioName?.toLowerCase().includes(query) ?? false)
      );
    }

    // Sort trades
    filtered = [...filtered].sort((a, b) => {
      let aVal: string | number, bVal: string | number;
      
      switch (sortField) {
        case 'openTime':
          aVal = new Date(a.openTime).getTime();
          bVal = new Date(b.openTime).getTime();
          break;
        case 'symbol':
          aVal = a.symbol;
          bVal = b.symbol;
          break;
        case 'pnl':
          aVal = parseFloat(a.realizedPnl || a.unrealizedPnl || '0') - parseFloat(a.totalFees || '0');
          bVal = parseFloat(b.realizedPnl || b.unrealizedPnl || '0') - parseFloat(b.totalFees || '0');
          break;
          case 'quantity':
          aVal = parseFloat(a.initialQuantity);
          bVal = parseFloat(b.initialQuantity);
          break;
        default:
          return 0;
      }
      
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [trades, statusFilter, typeFilter, searchQuery, sortField, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredTrades.length / ITEMS_PER_PAGE);
  const paginatedTrades = filteredTrades.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, typeFilter, searchQuery, sortField, sortOrder]);


  // Get status badge - Now with intelligent detection of close type
  const getStatusBadge = (status: string, trade: Trade) => {
    // Determine actual close type based on data, not just status
    const hasManualCloses = trade.manualCloses && trade.manualCloses.length > 0;
    const hasHitTakeProfits = trade.takeProfitLevels && trade.takeProfitLevels.some(tp => tp.isHit);
    
    if (status === 'COMPLETED' || status === 'PARTIAL') {
      // Check what type of close actually occurred
      if (hasManualCloses && !hasHitTakeProfits) {
        // Only manual closes, no TP hits
        return <Badge variant="outline" className="border-blue-600 text-blue-600"><X className="w-3 h-3 mr-1" />Manual Close</Badge>;
      } else if (!hasManualCloses && hasHitTakeProfits) {
        // Only TP hits, no manual closes
        return <Badge variant="default" className="bg-green-600"><TrendingUp className="w-3 h-3 mr-1" />TP Hit</Badge>;
      } else if (hasManualCloses && hasHitTakeProfits) {
        // Both - show as mixed, prioritize manual close
        return <Badge variant="outline" className="border-blue-600 text-blue-600"><X className="w-3 h-3 mr-1" />Manual Close</Badge>;
      } else if (status === 'PARTIAL') {
        // PARTIAL without clear close data - assume manual close
        return <Badge variant="outline" className="border-blue-600 text-blue-600"><X className="w-3 h-3 mr-1" />Manual Close</Badge>;
      }
    }
    
    // Default status display
    switch (status) {
      case 'PENDING':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'COMPLETED':
        return <Badge variant="default" className="bg-green-600"><TrendingUp className="w-3 h-3 mr-1" />TP Hit</Badge>;
      case 'CANCELLED':
        return <Badge variant="destructive"><TrendingDown className="w-3 h-3 mr-1" />SL Hit</Badge>;
      case 'PARTIAL':
        return <Badge variant="outline" className="border-blue-600 text-blue-600"><X className="w-3 h-3 mr-1" />Manual Close</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Get P&L display
  const getPnLDisplay = (trade: Trade) => {
    const pnl = parseFloat(trade.realizedPnl || trade.unrealizedPnl || '0');
    const fees = parseFloat(trade.totalFees || '0');
    const netPnL = pnl - fees;
    
    if (netPnL === 0) return <span className="text-muted-foreground">$0.00</span>;
    
    return (
      <span className={netPnL > 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
        {netPnL > 0 ? '+' : ''}${netPnL.toFixed(2)}
      </span>
    );
  };

  // Handle trade actions
  const handleViewTrade = (tradeId: string) => {
    router.push(`/${locale}/dashboard/trades/${tradeId}`);
  };


  const handleCloseTrade = (tradeId: string) => {
    setSelectedTradeId(tradeId);
    setCloseModalOpen(true);
  };

  const handleModalClose = () => {
    setSelectedTradeId(null);
    setCloseModalOpen(false);
    fetchTrades(); // Refresh trades after any changes
    onTradeUpdate?.(); // Notify parent component
  };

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
            <Button onClick={fetchTrades}>Try Again</Button>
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
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-[200px]"
                />
              </div>
              
              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={(value: TradeStatus) => setStatusFilter(value)}>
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
                </SelectContent>
              </Select>

              {/* Type Filter */}
              <Select value={typeFilter} onValueChange={(value: TradeType) => setTypeFilter(value)}>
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
          {paginatedTrades.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {filteredTrades.length === 0 
                  ? (statusFilter === 'ALL' && !searchQuery ? 'No trades found' : 'No trades match your filters')
                  : 'No trades on this page'
                }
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
                    <TableHead>Status</TableHead>
                    <TableHead>P&L</TableHead>
                    <TableHead>Open Time</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedTrades.map((trade) => (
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
                        {trade.averageEntryPrice && !isNaN(parseFloat(trade.averageEntryPrice)) ? `$${parseFloat(trade.averageEntryPrice).toFixed(2)}` : 'N/A'}
                      </TableCell>
                      <TableCell>{getStatusBadge(trade.status, trade)}</TableCell>
                      <TableCell>{getPnLDisplay(trade)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(trade.openTime), 'MMM dd, yyyy HH:mm')}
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
                          
                          {trade.status === 'PENDING' && (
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
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-muted-foreground">
                    Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredTrades.length)} of {filteredTrades.length} trades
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
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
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
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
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