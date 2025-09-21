'use client';

import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { useUserTimePreferencesWithFormatters } from '@/hooks/useUserTimePreferences';
import { 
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
  Image as ImageIcon
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PlaybookRuleChecklist } from './playbook-rule-checklist';

interface Playbook {
  id: string;
  name: string;
  description?: string;
  tradingRules?: string;
  isActive: boolean;
}

interface RuleCompletionData {
  ruleId: string;
  completed: boolean;
  note?: string;
}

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
    playbookId?: string | null;
    emotionBefore: string | null;
    emotionAfter: string | null;
    confidenceLevel: number | null;
    wasPlanned: boolean | null;
    followedRules: boolean | null;
    marketCondition: string | null;
    strategy: string | null;
    sessionNotes: string | null;
    ruleCompletionData?: string | null;
  };
  journal?: {
    journalEntry: string | null;
    quickNotes: string | null;
    lessonsLearned: string | null;
    whatWentWell: string | null;
    whatToImprove: string | null;
  };
  playbook?: Playbook;
  files?: Array<{
    id: string;
    fileUrl: string;
    originalName: string;
    mimeType: string;
    fileSize: number;
    createdAt?: string;
  }>;
}

interface TradeDetailModalProps {
  tradeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TradeDetailModal({ tradeId, open, onOpenChange }: TradeDetailModalProps) {
  const t = useTranslations();
  const { formatters } = useUserTimePreferencesWithFormatters();
  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);

  const fetchPlaybooks = useCallback(async () => {
    try {
      const response = await fetch('/api/playbooks');
      if (response.ok) {
        const data = await response.json();
        setPlaybooks(data.playbooks || []);
      }
    } catch (error) {
      console.error('Error fetching playbooks:', error);
    }
  }, []);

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
    } catch (err) {
      console.error('Error fetching trade details:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch trade details');
    } finally {
      setLoading(false);
    }
  }, [tradeId]);

  useEffect(() => {
    if (open && tradeId) {
      fetchTradeDetail();
      fetchPlaybooks();
    }
  }, [tradeId, open, fetchTradeDetail, fetchPlaybooks]);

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
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-center p-8">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading trade details...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (error) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <Alert>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </DialogContent>
      </Dialog>
    );
  }

  if (!trade) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              {trade.symbol} - Trade Details
            </DialogTitle>
            {getStatusBadge(trade.status)}
          </div>
        </DialogHeader>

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

              {trade.stopLoss && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Stop Loss</p>
                  <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                    <Shield className="w-3 h-3" />
                    ${parseFloat(trade.stopLoss).toFixed(2)}
                  </Badge>
                </div>
              )}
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
                <p>{formatters.formatDetailDate(trade.openTime)}</p>
              </div>
              {trade.closeTime && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Close Time</p>
                  <p>{formatters.formatDetailDate(trade.closeTime)}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="w-4 h-4" />
                Tags
              </CardTitle>
            </CardHeader>
            <CardContent>
              {trade.tags ? (
                <div className="flex flex-wrap gap-1">
                  {formatTags(trade.tags).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      <Tag className="w-3 h-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No tags added</p>
              )}
            </CardContent>
          </Card>

      {trade.files && trade.files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4" />
              Attachments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {trade.files.map((file) => (
                <a
                  key={file.id}
                  href={file.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-700"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={file.fileUrl}
                    alt={file.originalName || 'Trade attachment'}
                    className="h-28 w-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="p-2 text-xs bg-neutral-50 dark:bg-neutral-900/50">
                    <p className="font-medium truncate">{file.originalName || 'Attachment'}</p>
                    <p className="text-neutral-500 dark:text-neutral-400">
                      {Math.max(1, Math.round(Number(file.fileSize ?? 0) / 1024))} KB
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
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
                          {formatters.formatTradeDate(tp.hitTime)}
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
                          {formatters.formatDetailDate(entry.executionTime)}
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

        {/* Journal Section */}
        {trade.journal && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                {t('sections.journal')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {trade.journal.journalEntry && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{t('journal.journalEntry')}</p>
                  <p className="text-sm whitespace-pre-wrap">{trade.journal.journalEntry}</p>
                </div>
              )}
              {trade.journal.quickNotes && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{t('journal.quickNotes')}</p>
                  <p className="text-sm whitespace-pre-wrap">{trade.journal.quickNotes}</p>
                </div>
              )}
              {trade.journal.lessonsLearned && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{t('journal.lessonsLearned')}</p>
                  <p className="text-sm whitespace-pre-wrap">{trade.journal.lessonsLearned}</p>
                </div>
              )}
              {trade.journal.whatWentWell && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{t('journal.whatWentWell')}</p>
                  <p className="text-sm whitespace-pre-wrap">{trade.journal.whatWentWell}</p>
                </div>
              )}
              {trade.journal.whatToImprove && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{t('journal.whatToImprove')}</p>
                  <p className="text-sm whitespace-pre-wrap">{trade.journal.whatToImprove}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Playbook Rule Checklist */}
        {trade.psychology?.playbookId && (
          (() => {
            let ruleCompletionData: RuleCompletionData[] = [];

            // Parse rule completion data if available
            if (trade.psychology.ruleCompletionData) {
              try {
                const parsed = JSON.parse(trade.psychology.ruleCompletionData);
                ruleCompletionData = parsed.rules || [];
              } catch {
                // Ignore parsing errors
              }
            }

            return (
              <PlaybookRuleChecklist
                playbooks={playbooks.map(p => ({ 
                  ...p, 
                  description: p.description ?? undefined,
                  tradingRules: p.tradingRules ?? undefined
                }))}
                selectedPlaybookIds={trade.psychology?.playbookId ? [trade.psychology.playbookId] : []}
                onPlaybookSelect={() => {}} // Read-only in detail view
                ruleCompletionData={ruleCompletionData}
                onRuleCompletionChange={() => {}}
              />
            );
          })()
        )}
      </DialogContent>
    </Dialog>
  );
}
