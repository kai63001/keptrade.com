'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useUserTimePreferencesWithFormatters } from '@/hooks/useUserTimePreferences';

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
  BarChart3,
  Edit,
  X,
  MoreVertical,
  Trash2,
  BookOpen,
  Brain,
  Activity,
  Plus,
  CheckCircle,
  Circle,
  Image as ImageIcon,

} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { PlaybookRuleChecklist } from '@/components/trades/playbook-rule-checklist';
import { formatCurrency } from '@/lib/currency-format';

import { EditTradeModal } from '@/components/trades/edit-trade-modal';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';


interface TradePlaybook {
  id: string;
  ruleCompletions: string | null;
  overallCompliance: boolean | null;
  complianceNotes: string | null;
  playbook: {
    id: string;
    name: string;
    description: string | null;
    tradingRules: string | null;
    isActive: boolean;
    usageCount: number;
    successRate: string | null;
    avgPnl: string | null;
    createdAt: string;
    updatedAt: string;
  };
}

interface Playbook {
  id: string;
  name: string;
  description: string | null;
  tradingRules: string | null;
  isActive: boolean;
  usageCount: number;
  successRate: string | null;
  avgPnl: string | null;
  createdAt: string;
  updatedAt: string;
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
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'PARTIAL';
  derivedStatus?: 'PENDING' | 'TP' | 'SL' | 'MANUAL' | 'BREAKEVEN' | 'MULTIPLE';
  netPnl?: number;
  realizedPnl: string | null;
  unrealizedPnl: string | null;
  totalFees: string | null;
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
  manualCloses?: Array<{
    id: string;
    price: string;
    quantity: string;
    pnl: string | null;
    fees: string | null;
    executionTime: string;
    reason: string | null;
    notes: string | null;
  }>;
  psychology?: {
    emotionBefore: string | null;
    emotionAfter: string | null;
    confidenceLevel: number | null;
    wasPlanned: boolean | null;
    followedRules: boolean | null;
    marketCondition: string | null;
  };
  journal?: {
    journalEntry: string | null;
    quickNotes: string | null;
    lessonsLearned: string | null;
    whatWentWell: string | null;
    whatToImprove: string | null;
  };
  tradePlaybooks?: TradePlaybook[];
  files?: Array<{
    id: string;
    fileUrl: string;
    originalName: string;
    mimeType: string;
    fileSize: number;
    createdAt?: string;
  }>;
}



// Component to display rule completions in a readable format
function RuleCompletionDisplay({ 
  ruleCompletions, 
  playbook 
}: { 
  ruleCompletions: string;
  playbook: {
    tradingRules: string | null;
    name: string;
  };
}) {
  try {
    const completions = JSON.parse(ruleCompletions);
    const entries = Object.entries(completions);
    
    if (entries.length === 0) {
      return <p className="text-sm text-muted-foreground">No rules completed</p>;
    }

    // Parse playbook rules to get rule names
    const ruleMap: Record<string, string> = {};
    const ruleTextMap: Record<string, string> = {}; // Map rule IDs to rule text
    
    if (playbook.tradingRules) {
      try {
        const parsed = JSON.parse(playbook.tradingRules);
        if (Array.isArray(parsed)) {
          parsed.forEach(group => {
            if (group.rules && Array.isArray(group.rules)) {
              group.rules.forEach((rule: { id: string; rule: string }) => {
                // Store the rule text with just the rule ID as key
                ruleTextMap[rule.id] = rule.rule;
                // Also try various combinations of IDs that might be stored
                ruleMap[rule.id] = rule.rule;
                ruleMap[`${group.id}-${rule.id}`] = rule.rule;
                ruleMap[`${playbook.name}-${group.id}-${rule.id}`] = rule.rule;
              });
            }
          });
        }
      } catch (e) {
        console.error('Error parsing trading rules:', e);
      }
    }
    
    return (
      <div className="space-y-2">
        {entries.map(([ruleId, completed]) => {
          // Try to find the rule name from various mappings
          let ruleName = ruleMap[ruleId]; // Direct match
          
          if (!ruleName) {
            // Try to find by the last part of the rule ID
            const ruleIdParts = ruleId.split('-');
            const lastPart = ruleIdParts[ruleIdParts.length - 1];
            ruleName = ruleTextMap[lastPart] || ruleMap[lastPart];
          }
          
          if (!ruleName) {
            // Try to find by searching for partial matches
            const foundEntry = Object.entries(ruleMap).find(([key]) => 
              key.includes(ruleId) || ruleId.includes(key.split('-').pop() || '')
            );
            if (foundEntry) {
              ruleName = foundEntry[1];
            }
          }
          
          // Fallback to showing just the rule ID portion
          if (!ruleName) {
            const ruleIdParts = ruleId.split('-');
            const displayId = ruleIdParts[ruleIdParts.length - 1] || ruleId;
            ruleName = `Rule ${displayId}`;
          }
          
          return (
            <div key={ruleId} className="flex items-center gap-2 text-sm">
              {completed ? (
                <CheckCircle className="w-4 h-4 text-green-600" />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground" />
              )}
              <span className={completed ? 'text-green-600' : 'text-muted-foreground'}>
                {ruleName}: {completed ? 'Completed' : 'Not Completed'}
              </span>
            </div>
          );
        })}
      </div>
    );
  } catch (error) {
    return (
      <div className="text-sm text-red-600">
        Error displaying rule completions: {error instanceof Error ? error.message : 'Unknown error'}
      </div>
    );
  }
}

export default function TradeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tradeId = params.id as string;

  // User timezone preferences
  const { formatters } = useUserTimePreferencesWithFormatters();
  

  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPlaybookEditing, setIsPlaybookEditing] = useState(false);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [selectedPlaybookIds, setSelectedPlaybookIds] = useState<string[]>([]);
  const [ruleCompletionData, setRuleCompletionData] = useState<RuleCompletionData[]>([]);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [slCloseModalOpen, setSlCloseModalOpen] = useState(false);
  const [tpCloseModalOpen, setTpCloseModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  

  

  

  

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

  

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes || Number.isNaN(bytes)) return '0 KB';
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex += 1;
    }
    const precision = unitIndex === 0 ? 0 : size < 10 ? 1 : 0;
    return `${size.toFixed(precision)} ${units[unitIndex]}`;
  }
  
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

      // Update playbook data
      if (result.trade.tradePlaybooks) {
        const playbookIds = result.trade.tradePlaybooks.map((tp: TradePlaybook) => tp.playbook.id);
        setSelectedPlaybookIds(playbookIds);
        
        // Extract rule completion data - flatten to individual rule completions
        const completionData: RuleCompletionData[] = [];
        result.trade.tradePlaybooks.forEach((tp: TradePlaybook) => {
          if (tp.ruleCompletions) {
            try {
              const completions = JSON.parse(tp.ruleCompletions);
              Object.entries(completions).forEach(([ruleId, completed]) => {
                completionData.push({
                  ruleId,
                  completed: Boolean(completed),
                  note: tp.complianceNotes || undefined
                });
              });
            } catch (e) {
              console.error('Error parsing rule completions:', e);
            }
          }
        });
        setRuleCompletionData(completionData);
      }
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
      fetchPlaybooks();
    }
  }, [tradeId, fetchTradeDetail, fetchPlaybooks]);

  const handleOpenEditModal = () => {
    setIsEditModalOpen(true);
  };

  

  const handlePlaybookEditToggle = () => {
    if (isPlaybookEditing) {
      // Reset playbook selections when canceling
      if (trade?.tradePlaybooks) {
        const playbookIds = trade.tradePlaybooks.map(tp => tp.playbook.id);
        setSelectedPlaybookIds(playbookIds);
        
        // Reset rule completion data when canceling edit
        const completionData: RuleCompletionData[] = [];
        trade.tradePlaybooks.forEach(tp => {
          if (tp.ruleCompletions) {
            try {
              const completions = JSON.parse(tp.ruleCompletions);
              Object.entries(completions).forEach(([ruleId, completed]) => {
                completionData.push({
                  ruleId,
                  completed: Boolean(completed),
                  note: tp.complianceNotes || undefined
                });
              });
            } catch (e) {
              console.error('Error parsing rule completions:', e);
            }
          }
        });
        setRuleCompletionData(completionData);
      }
    }
    setIsPlaybookEditing(!isPlaybookEditing);
  };

  const handleSavePlaybooks = async () => {
    if (!trade) return;

    try {
      // Convert rule completion data back to the format expected by the API
      const playbookCompletions = selectedPlaybookIds.map(playbookId => {
        const playbookRules = ruleCompletionData.filter(r => r.ruleId.startsWith(playbookId + '-'));
        const completions: Record<string, boolean> = {};
        playbookRules.forEach(rule => {
          completions[rule.ruleId] = rule.completed;
        });
        
        return {
          playbookId,
          completions,
          overallCompliance: playbookRules.length > 0 ? playbookRules.every(r => r.completed) : null,
          notes: playbookRules.find(r => r.note)?.note || null
        };
      });
      
      // Create API call to update playbook associations
      // This would need a new API endpoint to handle playbook updates
      const response = await fetch(`/api/trades/${tradeId}/playbooks`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          selectedPlaybookIds,
          playbookCompletions
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update playbooks');
      }

      const result = await response.json();
      
      if (result.success) {
        toast.success('Playbooks updated successfully!');
        fetchTradeDetail(); // Refresh trade data
        setIsPlaybookEditing(false);
      } else {
        throw new Error(result.error || 'Failed to update playbooks');
      }
    } catch (err) {
      console.error('Error updating playbooks:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to update playbooks');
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
    fetchTradeDetail(); // Refresh trade data
  };

  const handleCloseTypeSelect = (type: 'manual' | 'tp' | 'sl') => {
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
      case 'TP':
      case 'COMPLETED':
        return <Badge variant="default" className="bg-green-600"><TrendingUp className="w-3 h-3 mr-1" />TP Hit</Badge>;
      case 'SL':
      case 'CANCELLED':
        return <Badge variant="destructive"><TrendingDown className="w-3 h-3 mr-1" />SL Hit</Badge>;
      case 'MANUAL':
      case 'PARTIAL':
        return <Badge variant="outline" className="border-blue-600 text-blue-600"><X className="w-3 h-3 mr-1" />Manual Close</Badge>;
      case 'BREAKEVEN':
        return <Badge variant="secondary" className="bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">≈ Breakeven</Badge>;
      case 'MULTIPLE':
        return <Badge variant="outline" className="border-orange-500 text-orange-600 dark:border-orange-400 dark:text-orange-400"><Activity className="w-3 h-3 mr-1" />Multiple Events</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPnLDisplay = (tradeData: TradeDetail) => {
    const realized = parseFloat(tradeData.realizedPnl || '0');
    const unrealized = parseFloat(tradeData.unrealizedPnl || '0');
    const totalFees = parseFloat(tradeData.totalFees || '0');
    const netPnL = typeof tradeData.netPnl === 'number'
      ? tradeData.netPnl
      : realized + unrealized - totalFees;

    return (
      <div className="text-right">
        <div className={`text-lg font-semibold ${netPnL > 0 ? 'text-green-600' : netPnL < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
          {netPnL > 0 ? '+' : ''}{formatCurrency(netPnL.toString())}
        </div>
        {realized !== 0 && (
          <div className="text-sm text-muted-foreground">
            Realized: {formatCurrency(realized.toString())}
          </div>
        )}
        {unrealized !== 0 && (
          <div className="text-sm text-muted-foreground">
            Unrealized: {formatCurrency(unrealized.toString())}
          </div>
        )}
        {totalFees > 0 && (
          <div className="text-sm text-muted-foreground">
            Fees: -{formatCurrency(totalFees.toString())}
          </div>
        )}
      </div>
    );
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
              {getStatusBadge(trade.derivedStatus ?? trade.status)}
            </h1>
            <p className="text-neutral-600 dark:text-neutral-400 mt-1">
              Trade opened on {formatters.formatDateOnly(trade.openTime)}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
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
              <DropdownMenuItem onClick={handleOpenEditModal}>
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
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">
            <BarChart3 className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="entries">
            <Activity className="w-4 h-4 mr-2" />
            Entries
          </TabsTrigger>
          <TabsTrigger value="journal">
            <FileText className="w-4 h-4 mr-2" />
            Journal
          </TabsTrigger>
          <TabsTrigger value="playbooks">
            <BookOpen className="w-4 h-4 mr-2" />
            Playbooks
          </TabsTrigger>
          <TabsTrigger value="psychology">
            <Brain className="w-4 h-4 mr-2" />
            Psychology
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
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
                <p>{trade.averageEntryPrice ? formatCurrency(trade.averageEntryPrice) : 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Exit Price</p>
                <p>{trade.averageExitPrice ? formatCurrency(trade.averageExitPrice) : 'N/A'}</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Stop Loss</p>
              {trade.stopLoss ? (
                <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                  <Shield className="w-3 h-3" />
                  {formatCurrency(trade.stopLoss)}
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
            {getPnLDisplay(trade)}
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

  
            {/* Attachments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Trade Attachments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {trade.files?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No attachments yet. Add screenshots or supporting images to enrich this trade.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {trade.files?.map((file) => (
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
                          className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="p-2 space-y-1 text-xs bg-neutral-50 dark:bg-neutral-900/60">
                          <p className="font-medium truncate">{file.originalName || 'Attachment'}</p>
                          <p className="text-neutral-500 dark:text-neutral-400">
                            {formatFileSize(Number(file.fileSize ?? 0))}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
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
                          <p className="font-medium">{formatCurrency(tp.price)}</p>
                          <p className="text-sm text-muted-foreground">
                            Quantity: {parseFloat(tp.quantity).toString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {tp.isHit ? (
                          <Badge variant="default" className="bg-green-600">
                            Hit at {formatCurrency(tp.actualPrice || tp.price)}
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

          {/* Manual Closes */}
          {trade.manualCloses && trade.manualCloses.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <X className="w-4 h-4" />
                  Manual Closes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {trade.manualCloses.map((mc, index) => (
                    <div key={mc.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-blue-600 text-blue-600">MC {index + 1}</Badge>
                        <div>
                          <p className="font-medium">{formatCurrency(mc.price)}</p>
                          <p className="text-sm text-muted-foreground">
                            Quantity: {parseFloat(mc.quantity).toString()}
                          </p>
                          {mc.reason && (
                            <p className="text-sm text-muted-foreground italic">{mc.reason}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="default" className="bg-blue-600">
                          Closed
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatters.formatTradeDate(mc.executionTime)}
                        </p>
                        {mc.pnl && parseFloat(mc.pnl) !== 0 && (
                          <p className={`text-xs font-medium mt-1 ${
                            parseFloat(mc.pnl) > 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            P&L: {parseFloat(mc.pnl) > 0 ? '+' : ''}{formatCurrency(mc.pnl)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="entries" className="space-y-6">
          {/* Trade Entries History */}
          {trade.entries && trade.entries.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Trade Entry & Exit History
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
                            {parseFloat(entry.quantity).toString()} @ {formatCurrency(entry.price)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatters.formatDetailDate(entry.executionTime)}
                          </p>
                          {entry.notes && (
                            <p className="text-sm text-muted-foreground italic">{entry.notes}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        {entry.pnl && parseFloat(entry.pnl) !== 0 && (
                          <p className={`font-medium ${parseFloat(entry.pnl) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {parseFloat(entry.pnl) > 0 ? '+' : ''}{formatCurrency(entry.pnl)}
                          </p>
                        )}
                        {entry.fees && parseFloat(entry.fees) > 0 && (
                          <p className="text-sm text-muted-foreground">
                            Fees: {formatCurrency(entry.fees)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-8 text-muted-foreground">
                No trade entries recorded
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="journal" className="space-y-6">
          {/* Trading Journal */}
          {trade.journal ? (
            <div className="space-y-6">
              {/* Journal Entry */}
              {trade.journal.journalEntry && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Journal Entry
                    </CardTitle>
                    <CardDescription className="text-sm text-muted-foreground">
                      Detailed analysis of your trade execution and outcome
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      <p className="whitespace-pre-wrap">{trade.journal.journalEntry}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Quick Notes */}
              {trade.journal.quickNotes && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Quick Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">{trade.journal.quickNotes}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Lessons Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* What Went Well */}
                {trade.journal.whatWentWell && (
                  <Card className="border-green-200 dark:border-green-800">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                        <CheckCircle className="w-4 h-4" />
                        What Went Well
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-green-50 dark:bg-green-950/20 p-4 rounded-lg">
                        <p className="text-sm whitespace-pre-wrap">{trade.journal.whatWentWell}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* What to Improve */}
                {trade.journal.whatToImprove && (
                  <Card className="border-orange-200 dark:border-orange-800">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-orange-700 dark:text-orange-400">
                        <Target className="w-4 h-4" />
                        What to Improve
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-orange-50 dark:bg-orange-950/20 p-4 rounded-lg">
                        <p className="text-sm whitespace-pre-wrap">{trade.journal.whatToImprove}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Lessons Learned */}
              {trade.journal.lessonsLearned && (
                <Card className="border-blue-200 dark:border-blue-800">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                      <BookOpen className="w-4 h-4" />
                      Lessons Learned
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">{trade.journal.lessonsLearned}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <div className="space-y-4">
                  <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-1">No Journal Entry</h3>
                    <p className="text-sm text-muted-foreground">
                      Add your thoughts, analysis, and lessons learned from this trade.
                    </p>
                  </div>
                  <Button onClick={handleOpenEditModal}>
                    <Edit className="w-4 h-4 mr-2" />
                    Add Journal Entry
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="playbooks" className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Associated Playbooks
            </h3>
            {isPlaybookEditing ? (
              <div className="flex gap-2">
                <Button onClick={handleSavePlaybooks} size="sm">
                  Save Changes
                </Button>
                <Button variant="outline" onClick={handlePlaybookEditToggle} size="sm">
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="outline" onClick={handlePlaybookEditToggle} size="sm">
                <Edit className="w-4 h-4 mr-2" />
                Edit Playbooks
              </Button>
            )}
          </div>

          {isPlaybookEditing ? (
            <div className="space-y-4">
              <PlaybookRuleChecklist
                playbooks={playbooks.map(p => ({ 
                  ...p, 
                  description: p.description ?? undefined,
                  tradingRules: p.tradingRules ?? undefined
                }))}
                selectedPlaybookIds={selectedPlaybookIds}
                onPlaybookSelect={setSelectedPlaybookIds}
                ruleCompletionData={ruleCompletionData}
                onRuleCompletionChange={setRuleCompletionData}
                showProgress={true}
                showCompliance={false}
                allowMultiple={true}
                className=""
              />
            </div>
          ) : trade.tradePlaybooks && trade.tradePlaybooks.length > 0 ? (
            <div className="space-y-4">
              {trade.tradePlaybooks.map((tradePlaybook) => (
                <Card key={tradePlaybook.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        {tradePlaybook.playbook.name}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        {tradePlaybook.overallCompliance !== null && (
                          <Badge variant={tradePlaybook.overallCompliance ? 'default' : 'destructive'}>
                            {tradePlaybook.overallCompliance ? 'Compliant' : 'Non-Compliant'}
                          </Badge>
                        )}
                        <Badge variant="outline">
                          {tradePlaybook.playbook.successRate ? `${tradePlaybook.playbook.successRate}% Win Rate` : 'No Data'}
                        </Badge>
                      </div>
                    </div>
                    {tradePlaybook.playbook.description && (
                      <p className="text-sm text-muted-foreground">
                        {tradePlaybook.playbook.description}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent>
                    {tradePlaybook.complianceNotes && (
                      <div className="mb-4">
                        <p className="text-sm font-medium text-muted-foreground mb-1">Compliance Notes</p>
                        <p className="text-sm">{tradePlaybook.complianceNotes}</p>
                      </div>
                    )}
                    {tradePlaybook.ruleCompletions && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Rule Completions</p>
                        <RuleCompletionDisplay 
                          ruleCompletions={tradePlaybook.ruleCompletions}
                          playbook={{
                            tradingRules: tradePlaybook.playbook.tradingRules,
                            name: tradePlaybook.playbook.name
                          }}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground mb-4">No playbooks associated with this trade</p>
                <Button variant="outline" onClick={handlePlaybookEditToggle}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Playbooks
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="psychology" className="space-y-6">
          {/* Psychology Data */}
          {trade.psychology ? (
            <div className="space-y-6">
              {/* Emotions Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-4 h-4" />
                    Emotional State
                  </CardTitle>
                  <CardDescription className="text-sm text-muted-foreground">
                    Your emotional state before and after the trade
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {trade.psychology.emotionBefore && (
                      <div className="text-center p-4 bg-muted/30 rounded-lg">
                        <p className="text-sm font-medium text-muted-foreground mb-2">Before Trade</p>
                        <Badge variant="secondary" className="text-base px-4 py-2">
                          {trade.psychology.emotionBefore}
                        </Badge>
                      </div>
                    )}
                    {trade.psychology.emotionAfter && (
                      <div className="text-center p-4 bg-muted/30 rounded-lg">
                        <p className="text-sm font-medium text-muted-foreground mb-2">After Trade</p>
                        <Badge variant="secondary" className="text-base px-4 py-2">
                          {trade.psychology.emotionAfter}
                        </Badge>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Confidence and Planning */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {trade.psychology.confidenceLevel && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <Target className="w-4 h-4" />
                        Confidence Level
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                      <div className="text-3xl font-bold text-primary mb-2">
                        {trade.psychology.confidenceLevel}/10
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${(trade.psychology.confidenceLevel / 10) * 100}%` }}
                        ></div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card className={trade.psychology.wasPlanned ? 'border-green-200 dark:border-green-800' : 'border-red-200 dark:border-red-800'}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4" />
                      Was Planned
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-center">
                    <Badge variant={trade.psychology.wasPlanned ? 'default' : 'destructive'} className="text-lg px-4 py-2">
                      {trade.psychology.wasPlanned ? 'Yes' : 'No'}
                    </Badge>
                  </CardContent>
                </Card>

                <Card className={trade.psychology.followedRules ? 'border-green-200 dark:border-green-800' : 'border-red-200 dark:border-red-800'}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Shield className="w-4 h-4" />
                      Followed Rules
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-center">
                    <Badge variant={trade.psychology.followedRules ? 'default' : 'destructive'} className="text-lg px-4 py-2">
                      {trade.psychology.followedRules ? 'Yes' : 'No'}
                    </Badge>
                  </CardContent>
                </Card>
              </div>

              {/* Market Conditions */}
              {trade.psychology.marketCondition && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4" />
                      Market Conditions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center p-4 bg-muted/30 rounded-lg">
                      <Badge variant="outline" className="text-base px-4 py-2">
                        {trade.psychology.marketCondition}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <div className="space-y-4">
                  <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                    <Brain className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-1">No Psychology Data</h3>
                    <p className="text-sm text-muted-foreground">
                      Track your emotional state and trading discipline for better analysis.
                    </p>
                  </div>
                  <Button onClick={handleOpenEditModal}>
                    <Edit className="w-4 h-4 mr-2" />
                    Add Psychology Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
      </TabsContent>
      </Tabs>

      {/* Edit Trade Modal */}
          <EditTradeModal
            tradeId={trade.id}
            open={isEditModalOpen}
            onOpenChange={setIsEditModalOpen}
            onSuccess={() => {
              // Refresh trade data after successful edit
              fetchTradeDetail();
            }}
          />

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
