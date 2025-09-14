'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { 
  ArrowLeft,
  Calendar,
  Clock,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Target,
  Shield,
  FileText,
  Tag,
  BarChart3,
  Edit,
  X,
  MoreVertical,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CloseTradeModal } from '@/components/trades/close-trade-modal';
import { SlCloseModal } from '@/components/trades/sl-close-modal';
import { TpCloseModal } from '@/components/trades/tp-close-modal';

interface TradeDetail {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  initialQuantity: string;
  currentQuantity: string;
  averageEntryPrice: string | null;
  averageExitPrice: string | null;
  stopLoss: string | null;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  realizedPnl: string | null;
  unrealizedPnl: string | null;
  totalFees: string | null;
  notes: string | null;
  tags: string | null;
  openTime: string;
  closeTime: string | null;
  entries: Array<{
    id: string;
    type: 'ENTRY' | 'EXIT';
    quantity: string;
    price: string;
    fees: string | null;
    pnl: string | null;
    executionTime: string;
    notes: string | null;
  }>;
  takeProfitLevels: Array<{
    id: string;
    level: number;
    price: string;
    quantity: string;
    isHit: boolean;
    hitTime: string | null;
    actualPrice: string | null;
  }>;
  psychology?: {
    emotionBefore: string | null;
    emotionAfter: string | null;
    confidenceLevel: number | null;
    wasPlanned: boolean | null;
    followedRules: boolean | null;
    marketCondition: string | null;
    strategy: string | null;
    sessionNotes: string | null;
  };
}

export default function TradeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tradeId = params.id as string;

  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [slCloseModalOpen, setSlCloseModalOpen] = useState(false);
  const [tpCloseModalOpen, setTpCloseModalOpen] = useState(false);
  const [closeType, setCloseType] = useState<'manual' | 'tp' | 'sl' | null>(null);
  const [editForm, setEditForm] = useState({
    stopLoss: '',
    notes: '',
    tags: ''
  });

  const fetchTradeDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/trades/${tradeId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch trade details: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch trade details');
      }

      setTrade(result.trade);
      
      // Update edit form with current trade data
      setEditForm({
        stopLoss: result.trade.stopLoss || '',
        notes: result.trade.notes || '',
        tags: result.trade.tags ? formatTags(result.trade.tags).join(', ') : ''
      });
    } catch (err) {
      console.error('Error fetching trade details:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch trade details');
    } finally {
      setLoading(false);
    }
  }, [tradeId]);

  useEffect(() => {
    if (tradeId) {
      fetchTradeDetail();
    }
  }, [tradeId, fetchTradeDetail]);

  const handleEditToggle = () => {
    if (isEditing) {
      // Reset form when canceling
      if (trade) {
        setEditForm({
          stopLoss: trade.stopLoss || '',
          notes: trade.notes || '',
          tags: trade.tags ? formatTags(trade.tags).join(', ') : ''
        });
      }
    }
    setIsEditing(!isEditing);
  };

  const handleSaveChanges = async () => {
    if (!trade) return;

    try {
      const response = await fetch(`/api/trades/${tradeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stopLoss: editForm.stopLoss || null,
          notes: editForm.notes || null,
          tags: editForm.tags ? editForm.tags.split(',').map(tag => tag.trim()).filter(Boolean) : null
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update trade');
      }

      const result = await response.json();
      
      if (result.success) {
        toast.success('Trade updated successfully!');
        fetchTradeDetail(); // Refresh trade data
        setIsEditing(false);
      } else {
        throw new Error(result.error || 'Failed to update trade');
      }
    } catch (err) {
      console.error('Error updating trade:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to update trade');
    }
  };

  const handleDeleteTrade = async () => {
    if (!trade) return;
    
    const confirmed = window.confirm(
      `Are you sure you want to delete the ${trade.symbol} trade? This action cannot be undone.`
    );
    
    if (!confirmed) return;

    try {
      const response = await fetch(`/api/trades/${tradeId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete trade');
      }

      const result = await response.json();
      
      if (result.success) {
        toast.success('Trade deleted successfully!');
        router.back(); // Navigate back to trades list
      } else {
        throw new Error(result.error || 'Failed to delete trade');
      }
    } catch (err) {
      console.error('Error deleting trade:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to delete trade');
    }
  };

  const handleCloseTradeComplete = () => {
    setCloseModalOpen(false);
    setSlCloseModalOpen(false);
    setTpCloseModalOpen(false);
    setCloseType(null);
    fetchTradeDetail(); // Refresh trade data
  };

  const handleCloseTypeSelect = (type: 'manual' | 'tp' | 'sl') => {
    setCloseType(type);
    switch (type) {
      case 'manual':
        setCloseModalOpen(true);
        break;
      case 'sl':
        setSlCloseModalOpen(true);
        break;
      case 'tp':
        setTpCloseModalOpen(true);
        break;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'COMPLETED':
        return <Badge variant="default" className="bg-green-600"><TrendingUp className="w-3 h-3 mr-1" />TP Hit</Badge>;
      case 'CANCELLED':
        return <Badge variant="destructive"><TrendingDown className="w-3 h-3 mr-1" />SL Hit</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPnLDisplay = (realizedPnl: string | null, unrealizedPnl: string | null, fees: string | null) => {
    const realized = parseFloat(realizedPnl || '0');
    const unrealized = parseFloat(unrealizedPnl || '0');
    const totalFees = parseFloat(fees || '0');
    const netPnL = realized + unrealized - totalFees;
    
    return (
      <div className="text-right">
        <div className={`text-lg font-semibold ${netPnL > 0 ? 'text-green-600' : netPnL < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
          {netPnL > 0 ? '+' : ''}${netPnL.toFixed(2)}
        </div>
        {realized !== 0 && (
          <div className="text-sm text-muted-foreground">
            Realized: ${realized.toFixed(2)}
          </div>
        )}
        {unrealized !== 0 && (
          <div className="text-sm text-muted-foreground">
            Unrealized: ${unrealized.toFixed(2)}
          </div>
        )}
        {totalFees > 0 && (
          <div className="text-sm text-muted-foreground">
            Fees: -${totalFees.toFixed(2)}
          </div>
        )}
      </div>
    );
  };

  const formatTags = (tags: string | null): string[] => {
    if (!tags) return [];
    try {
      const parsed = JSON.parse(tags);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return tags.split(',').map(tag => tag.trim()).filter(Boolean);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-md" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Trade Details</h1>
          </div>
        </div>
        
        <Alert>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!trade) return null;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Trades
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white flex items-center gap-3">
              <BarChart3 className="w-8 h-8" />
              {trade.symbol} Trade Details
              {getStatusBadge(trade.status)}
            </h1>
            <p className="text-neutral-600 dark:text-neutral-400 mt-1">
              Trade opened on {format(new Date(trade.openTime), 'PPP')}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button onClick={handleSaveChanges}>
                Save Changes
              </Button>
              <Button variant="outline" onClick={handleEditToggle}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              {trade.status === 'PENDING' && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      <X className="w-4 h-4 mr-2" />
                      Close Trade
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleCloseTypeSelect('manual')}>
                      Manual Close
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleCloseTypeSelect('tp')}>
                      Take Profit Hit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleCloseTypeSelect('sl')}>
                      Stop Loss Hit
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleEditToggle}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Trade
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={handleDeleteTrade}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Trade
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Basic Trade Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Trade Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Symbol</p>
                <p className="font-semibold">{trade.symbol}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Type</p>
                <Badge variant={trade.type === 'BUY' ? 'default' : 'secondary'}>
                  {trade.type}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Initial Quantity</p>
                <p>{parseFloat(trade.initialQuantity).toString()}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Current Quantity</p>
                <p>{parseFloat(trade.currentQuantity).toString()}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Entry Price</p>
                <p>{trade.averageEntryPrice ? `$${parseFloat(trade.averageEntryPrice).toFixed(2)}` : 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Exit Price</p>
                <p>{trade.averageExitPrice ? `$${parseFloat(trade.averageExitPrice).toFixed(2)}` : 'N/A'}</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Stop Loss</p>
              {isEditing ? (
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Enter stop loss price"
                  value={editForm.stopLoss}
                  onChange={(e) => setEditForm(prev => ({ ...prev, stopLoss: e.target.value }))}
                  className="w-32"
                />
              ) : trade.stopLoss ? (
                <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                  <Shield className="w-3 h-3" />
                  ${parseFloat(trade.stopLoss).toFixed(2)}
                </Badge>
              ) : (
                <span className="text-muted-foreground text-sm">Not set</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* P&L Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Profit & Loss
            </CardTitle>
          </CardHeader>
          <CardContent>
            {getPnLDisplay(trade.realizedPnl, trade.unrealizedPnl, trade.totalFees)}
          </CardContent>
        </Card>

        {/* Time Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Timing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Open Time</p>
              <p>{format(new Date(trade.openTime), 'PPP p')}</p>
            </div>
            {trade.closeTime && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Close Time</p>
                <p>{format(new Date(trade.closeTime), 'PPP p')}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notes and Tags */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Notes & Tags
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="notes" className="text-sm font-medium text-muted-foreground mb-2">Notes</Label>
              {isEditing ? (
                <Textarea
                  id="notes"
                  placeholder="Enter trade notes..."
                  value={editForm.notes}
                  onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                  className="mt-1"
                  rows={3}
                />
              ) : trade.notes ? (
                <p className="text-sm mt-1">{trade.notes}</p>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">No notes</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="tags" className="text-sm font-medium text-muted-foreground mb-2">Tags</Label>
              {isEditing ? (
                <Input
                  id="tags"
                  placeholder="Enter tags separated by commas..."
                  value={editForm.tags}
                  onChange={(e) => setEditForm(prev => ({ ...prev, tags: e.target.value }))}
                  className="mt-1"
                />
              ) : trade.tags && formatTags(trade.tags).length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-2">
                  {formatTags(trade.tags).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      <Tag className="w-3 h-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">No tags</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Take Profit Levels */}
      {trade.takeProfitLevels && trade.takeProfitLevels.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              Take Profit Levels
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {trade.takeProfitLevels.map((tp) => (
                <div key={tp.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">TP {tp.level}</Badge>
                    <div>
                      <p className="font-medium">${parseFloat(tp.price).toFixed(2)}</p>
                      <p className="text-sm text-muted-foreground">
                        Quantity: {parseFloat(tp.quantity).toString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {tp.isHit ? (
                      <Badge variant="default" className="bg-green-600">
                        Hit at ${parseFloat(tp.actualPrice || tp.price).toFixed(2)}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Pending</Badge>
                    )}
                    {tp.hitTime && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(tp.hitTime), 'MMM dd, HH:mm')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trade Entries History */}
      {trade.entries && trade.entries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Trade History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {trade.entries.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Badge variant={entry.type === 'ENTRY' ? 'default' : 'secondary'}>
                      {entry.type}
                    </Badge>
                    <div>
                      <p className="font-medium">
                        {parseFloat(entry.quantity).toString()} @ ${parseFloat(entry.price).toFixed(2)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(entry.executionTime), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {entry.pnl && parseFloat(entry.pnl) !== 0 && (
                      <p className={`font-medium ${parseFloat(entry.pnl) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {parseFloat(entry.pnl) > 0 ? '+' : ''}${parseFloat(entry.pnl).toFixed(2)}
                      </p>
                    )}
                    {entry.fees && parseFloat(entry.fees) > 0 && (
                      <p className="text-sm text-muted-foreground">
                        Fees: ${parseFloat(entry.fees).toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Psychology Data */}
      {trade.psychology && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Trade Psychology
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {trade.psychology.emotionBefore && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Emotion Before</p>
                  <p>{trade.psychology.emotionBefore}</p>
                </div>
              )}
              {trade.psychology.emotionAfter && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Emotion After</p>
                  <p>{trade.psychology.emotionAfter}</p>
                </div>
              )}
              {trade.psychology.confidenceLevel && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Confidence Level</p>
                  <p>{trade.psychology.confidenceLevel}/10</p>
                </div>
              )}
              {trade.psychology.strategy && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Strategy</p>
                  <p>{trade.psychology.strategy}</p>
                </div>
              )}
            </div>
            
            {trade.psychology.sessionNotes && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Session Notes</p>
                <p className="text-sm">{trade.psychology.sessionNotes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Close Trade Modal */}
      <CloseTradeModal
        tradeId={tradeId}
        open={closeModalOpen}
        onOpenChange={setCloseModalOpen}
        onClose={handleCloseTradeComplete}
      />

      {/* Stop Loss Close Modal */}
      <SlCloseModal
        tradeId={tradeId}
        currentStopLoss={trade?.stopLoss || null}
        open={slCloseModalOpen}
        onOpenChange={setSlCloseModalOpen}
        onClose={handleCloseTradeComplete}
      />

      {/* Take Profit Close Modal */}
      <TpCloseModal
        tradeId={tradeId}
        currentTpLevels={trade?.takeProfitLevels || []}
        currentQuantity={trade?.currentQuantity || '0'}
        open={tpCloseModalOpen}
        onOpenChange={setTpCloseModalOpen}
        onClose={handleCloseTradeComplete}
      />
    </div>
  );
}
