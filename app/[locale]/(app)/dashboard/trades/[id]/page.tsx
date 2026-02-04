'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import Image from 'next/image';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';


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



/**
 * Render a human-readable list of rule completion statuses for a playbook.
 *
 * Parses the `ruleCompletions` JSON and resolves readable rule names from `playbook.tradingRules`,
 * then renders each rule with a completion icon and localized completion text. If `ruleCompletions`
 * contains no entries an empty-state message is shown. If parsing fails an error message is rendered.
 *
 * @param ruleCompletions - A JSON string mapping rule IDs to booleans (e.g., `{"rule-1": true}`).
 * @param playbook - Playbook metadata used to resolve rule names; `tradingRules` is a JSON string
 *                   describing grouped rules and `name` is used as part of resolution fallbacks.
 * @returns A JSX element showing the list of rule completions, an empty message, or an error message.
 */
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
  const tRuleCompletion = useTranslations('trades.detail.ruleCompletion');
  try {
    const completions = JSON.parse(ruleCompletions);
    const entries = Object.entries(completions);
    
    if (entries.length === 0) {
      return <p className="text-sm text-muted-foreground">{tRuleCompletion('empty')}</p>;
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
            ruleName = tRuleCompletion('fallbackName', { id: displayId });
          }
          
          return (
            <div key={ruleId} className="flex items-center gap-2 text-sm">
              {completed ? (
                <CheckCircle className="w-4 h-4 text-green-600" />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground" />
              )}
              <span className={completed ? 'text-green-600' : 'text-muted-foreground'}>
                {ruleName}: {completed ? tRuleCompletion('completed') : tRuleCompletion('notCompleted')}
              </span>
            </div>
          );
        })}
      </div>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : tRuleCompletion('unknownError');
    return (
      <div className="text-sm text-red-600">
        {tRuleCompletion('error', { message })}
      </div>
    );
  }
}

/**
 * Renders the trade detail page for a single trade and manages its data, UI state, and user interactions.
 *
 * Shows an overview, entries, journal, playbooks, and psychology tabs; a right-hand snapshot/sidebar; and controls
 * to edit, close, delete, and manage playbooks and attachments. Handles fetching and refreshing trade and playbook
 * data, parsing and persisting playbook rule completions, attachment previewing, and modal workflows.
 *
 * Side effects:
 * - Fetches trade detail and playbook lists from the server.
 * - Sends updates for playbook associations and deletions to the server.
 * - Displays toast notifications and navigates back on successful delete.
 *
 * Interacts with these API endpoints (client-side):
 * - GET /api/trades/{tradeId}
 * - GET /api/playbooks
 * - PUT /api/trades/{tradeId}/playbooks
 * - DELETE /api/trades/{tradeId}
 *
 * @returns The rendered trade detail React element.
 */
export default function TradeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tradeId = params.id as string;
  const t = useTranslations('trades.detail');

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
  const [attachmentModalOpen, setAttachmentModalOpen] = useState(false);
  const [selectedAttachment, setSelectedAttachment] = useState<NonNullable<TradeDetail['files']>[number] | null>(null);
  


  const journalQuickNoteLines = trade?.journal?.quickNotes
    ?.split('\n')
    .map(note => note.trim())
    .filter(note => note.length > 0);

  const journalHighlightCards = [
    trade?.journal?.whatWentWell && {
      key: 'whatWentWell',
      title: t('journal.focus.items.whatWentWell'),
      icon: CheckCircle,
      borderClass: 'border-emerald-200 dark:border-emerald-800',
      textClass: 'text-emerald-700 dark:text-emerald-300',
      backgroundClass: 'bg-emerald-50 dark:bg-emerald-950/20',
      body: trade.journal.whatWentWell,
    },
    trade?.journal?.whatToImprove && {
      key: 'whatToImprove',
      title: t('journal.focus.items.whatToImprove'),
      icon: Target,
      borderClass: 'border-amber-200 dark:border-amber-800',
      textClass: 'text-amber-700 dark:text-amber-300',
      backgroundClass: 'bg-amber-50 dark:bg-amber-950/20',
      body: trade.journal.whatToImprove,
    },
  ].filter(Boolean) as Array<{
    key: string;
    title: string;
    icon: typeof CheckCircle;
    borderClass: string;
    textClass: string;
    backgroundClass: string;
    body: string;
  }>;

  const confidenceLevel = trade?.psychology?.confidenceLevel;
  const psychologyDisciplineStates = [
    {
      key: 'wasPlanned',
      label: t('psychology.discipline.wasPlanned.label'),
      value: trade?.psychology?.wasPlanned,
      positiveCopy: t('psychology.discipline.wasPlanned.positiveCopy'),
      negativeCopy: t('psychology.discipline.wasPlanned.negativeCopy'),
      badgePositive: t('psychology.discipline.wasPlanned.badgePositive'),
      badgeNegative: t('psychology.discipline.wasPlanned.badgeNegative'),
      icon: CheckCircle,
    },
    {
      key: 'followedRules',
      label: t('psychology.discipline.followedRules.label'),
      value: trade?.psychology?.followedRules,
      positiveCopy: t('psychology.discipline.followedRules.positiveCopy'),
      negativeCopy: t('psychology.discipline.followedRules.negativeCopy'),
      badgePositive: t('psychology.discipline.followedRules.badgePositive'),
      badgeNegative: t('psychology.discipline.followedRules.badgeNegative'),
      icon: Shield,
    },
  ];

  const confidenceCopy =
    typeof confidenceLevel === 'number'
      ? confidenceLevel >= 8
        ? t('psychology.confidence.high')
        : confidenceLevel >= 5
          ? t('psychology.confidence.medium')
          : t('psychology.confidence.low')
      : null;

  const hasEmotionalStates = Boolean(
    trade?.psychology?.emotionBefore || trade?.psychology?.emotionAfter,
  );


  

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

  const handleAttachmentClick = useCallback((file: NonNullable<TradeDetail['files']>[number]) => {
    setSelectedAttachment(file);
    setAttachmentModalOpen(true);
  }, []);

  const handleAttachmentModalChange = useCallback((open: boolean) => {
    setAttachmentModalOpen(open);
    if (!open) {
      setSelectedAttachment(null);
    }
  }, []);
  
  const fetchTradeDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/trades/${tradeId}`);
      
      if (!response.ok) {
        throw new Error(t('errors.fetchDetailsWithStatus', { status: response.status }));
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || t('errors.fetchDetails'));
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
      setError(err instanceof Error ? err.message : t('errors.fetchDetails'));
    } finally {
      setLoading(false);
    }
  }, [tradeId, t]);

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
        throw new Error(t('errors.updatePlaybooks'));
      }

      const result = await response.json();
      
      if (result.success) {
        toast.success(t('toast.playbooksUpdateSuccess'));
        fetchTradeDetail(); // Refresh trade data
        setIsPlaybookEditing(false);
      } else {
        throw new Error(result.error || t('errors.updatePlaybooks'));
      }
    } catch (err) {
      console.error('Error updating playbooks:', err);
      toast.error(err instanceof Error ? err.message : t('errors.updatePlaybooks'));
    }
  };

  const handleDeleteTrade = async () => {
    if (!trade) return;
    
    const confirmed = window.confirm(
      t('confirmDelete', { symbol: trade.symbol })
    );
    
    if (!confirmed) return;

    try {
      const response = await fetch(`/api/trades/${tradeId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(t('errors.deleteTrade'));
      }

      const result = await response.json();
      
      if (result.success) {
        toast.success(t('toast.deleteSuccess'));
        router.back(); // Navigate back to trades list
      } else {
        throw new Error(result.error || t('errors.deleteTrade'));
      }
    } catch (err) {
      console.error('Error deleting trade:', err);
      toast.error(err instanceof Error ? err.message : t('errors.deleteTrade'));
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
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />{t('status.pending')}</Badge>;
      case 'TP':
      case 'COMPLETED':
        return <Badge variant="default" className="bg-green-600"><TrendingUp className="w-3 h-3 mr-1" />{t('status.tpHit')}</Badge>;
      case 'SL':
      case 'CANCELLED':
        return <Badge variant="destructive"><TrendingDown className="w-3 h-3 mr-1" />{t('status.slHit')}</Badge>;
      case 'MANUAL':
      case 'PARTIAL':
        return <Badge variant="outline" className="border-blue-600 text-blue-600"><X className="w-3 h-3 mr-1" />{t('status.manualClose')}</Badge>;
      case 'BREAKEVEN':
        return <Badge variant="secondary" className="bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">{t('status.breakeven')}</Badge>;
      case 'MULTIPLE':
        return <Badge variant="outline" className="border-orange-500 text-orange-600 dark:border-orange-400 dark:text-orange-400"><Activity className="w-3 h-3 mr-1" />{t('status.multipleEvents')}</Badge>;
      default:
        return <Badge variant="outline">{t('status.fallback', { status })}</Badge>;
    }
  };

  const getEntryTypeLabel = (type: 'ENTRY' | 'EXIT') =>
    type === 'ENTRY' ? t('entries.types.entry') : t('entries.types.exit');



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
            {t('actions.back')}
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">{t('title')}</h1>
          </div>
        </div>
        
        <Alert>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!trade) return null;

  const statusBadge = getStatusBadge(trade.derivedStatus ?? trade.status);
  const openDateLabel = formatters.formatDetailDate(trade.openTime);
  const closeDateLabel = trade.closeTime ? formatters.formatDetailDate(trade.closeTime) : null;
  const realizedPnLValue = parseFloat(trade.realizedPnl || '0');
  const unrealizedPnLValue = parseFloat(trade.unrealizedPnl || '0');
  const totalFeesValue = parseFloat(trade.totalFees || '0');
  const netPnLValue = typeof trade.netPnl === 'number'
    ? trade.netPnl
    : realizedPnLValue + unrealizedPnLValue - totalFeesValue;
  const tpLevelsCount = trade.takeProfitLevels?.length ?? 0;
  const tpHitCount = trade.takeProfitLevels?.filter(tp => tp.isHit).length ?? 0;
  const manualCloseCount = trade.manualCloses?.length ?? 0;
  const activePlaybookCount = trade.tradePlaybooks?.length ?? 0;
  const compliantPlaybookCount = trade.tradePlaybooks?.filter(tp => tp.overallCompliance)?.length ?? 0;
  const tradeDuration = (() => {
    if (!trade.closeTime) return t('duration.open');
    const open = new Date(trade.openTime);
    const close = new Date(trade.closeTime);

    if (Number.isNaN(open.getTime()) || Number.isNaN(close.getTime())) {
      return t('common.emDash');
    }

    const diff = Math.max(0, close.getTime() - open.getTime());
    const totalMinutes = Math.floor(diff / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    const parts: string[] = [];
    if (days) parts.push(`${days}d`);
    if (hours) parts.push(`${hours}h`);
    if (minutes && parts.length < 2) parts.push(`${minutes}m`);
    if (!parts.length) return t('duration.lessThanMinute');
    return parts.join(' ');
  })();

  return (
    <div className="p-6 space-y-8">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <Button variant="ghost" onClick={() => router.back()} className="rounded-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t('actions.back')}
              </Button>
              <div className="flex flex-wrap items-center gap-3">
                <BarChart3 className="w-8 h-8 text-primary" />
                <span className="text-3xl font-bold text-neutral-900 dark:text-white">
                  {t('header.tradeLabel', { symbol: trade.symbol })}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={trade.type === 'BUY' ? 'default' : 'secondary'} className="px-3 py-1">
                    {trade.type}
                  </Badge>
                  {statusBadge}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-600 dark:text-neutral-300">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>{t('header.opened', { date: openDateLabel })}</span>
              </div>
              {closeDateLabel && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>{t('header.closed', { date: closeDateLabel })}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{tradeDuration}</span>
              </div>
              {tpLevelsCount > 0 && (
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  <span>{t('header.targetsHit', { hit: tpHitCount, total: tpLevelsCount })}</span>
                </div>
              )}
              {manualCloseCount > 0 && (
                <div className="flex items-center gap-2">
                  <X className="w-4 h-4" />
                  <span>{t('header.manualCloses', { count: manualCloseCount })}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" onClick={handleOpenEditModal} className="flex items-center gap-2">
              <Edit className="w-4 h-4" />
              {t('actions.editTrade')}
            </Button>
            {trade.status === 'PENDING' && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="default" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-600/90">
                    <X className="w-4 h-4" />
                    {t('actions.closeTrade')}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[200px]">
                  <DropdownMenuItem onClick={() => handleCloseTypeSelect('manual')}>
                    {t('closeMenu.manual')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleCloseTypeSelect('tp')}>
                    {t('closeMenu.tp')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleCloseTypeSelect('sl')}>
                    {t('closeMenu.sl')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={handleDeleteTrade}
                  className="text-red-600 focus:text-red-600"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t('actions.deleteTrade')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="flex flex-wrap gap-2 rounded-lg border border-border/60 bg-muted/30 p-1">
              <TabsTrigger
                value="overview"
                className="min-w-[140px] flex-1 justify-start gap-2 rounded-md px-4 py-2"
              >
                <BarChart3 className="w-4 h-4" />
                {t('tabs.overview')}
              </TabsTrigger>
              <TabsTrigger
                value="entries"
                className="min-w-[140px] flex-1 justify-start gap-2 rounded-md px-4 py-2"
              >
                <Activity className="w-4 h-4" />
                {t('tabs.entries')}
              </TabsTrigger>
              <TabsTrigger
                value="journal"
                className="min-w-[140px] flex-1 justify-start gap-2 rounded-md px-4 py-2"
              >
                <FileText className="w-4 h-4" />
                {t('tabs.journal')}
              </TabsTrigger>
              <TabsTrigger
                value="playbooks"
                className="min-w-[140px] flex-1 justify-start gap-2 rounded-md px-4 py-2"
              >
                <BookOpen className="w-4 h-4" />
                {t('tabs.playbooks')}
              </TabsTrigger>
              <TabsTrigger
                value="psychology"
                className="min-w-[140px] flex-1 justify-start gap-2 rounded-md px-4 py-2"
              >
                <Brain className="w-4 h-4" />
                {t('tabs.psychology')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      {t('overview.position.title')}
                    </CardTitle>
                    <CardDescription>
                      {t('overview.position.description')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.symbol')}</p>
                        <p className="text-lg font-semibold">{trade.symbol}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.type')}</p>
                        <Badge variant={trade.type === 'BUY' ? 'default' : 'secondary'}>
                          {trade.type}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.initialQuantity')}</p>
                        <p className="font-medium">{parseFloat(trade.initialQuantity).toString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.currentQuantity')}</p>
                        <p className="font-medium">{parseFloat(trade.currentQuantity).toString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.averageEntry')}</p>
                        <p className="font-medium">
                          {trade.averageEntryPrice ? formatCurrency(trade.averageEntryPrice) : t('common.notAvailable')}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.averageExit')}</p>
                        <p className="font-medium">
                          {trade.averageExitPrice ? formatCurrency(trade.averageExitPrice) : t('common.notAvailable')}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.stopLoss')}</p>
                        <p className="font-medium">
                          {trade.stopLoss ? formatCurrency(trade.stopLoss) : t('common.notSet')}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t('overview.position.labels.totalFees')}</p>
                        <p className="font-medium">
                          {totalFeesValue > 0 ? formatCurrency(totalFeesValue.toString()) : t('common.emDash')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      {t('overview.performance.title')}
                    </CardTitle>
                    <CardDescription>
                      {t('overview.performance.description')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="rounded-lg border bg-muted/20 p-4">
                      <p className="text-xs font-medium uppercase text-muted-foreground">{t('pnl.netLabel')}</p>
                      <p
                        className={`mt-2 text-3xl font-semibold ${
                          netPnLValue > 0
                            ? 'text-green-600'
                            : netPnLValue < 0
                              ? 'text-red-600'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {netPnLValue > 0 ? '+' : ''}{formatCurrency(netPnLValue.toString())}
                      </p>
                    </div>
                    <div className="grid gap-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{t('overview.performance.labels.realized')}</span>
                        <span className={realizedPnLValue !== 0 ? (realizedPnLValue > 0 ? 'text-green-600' : 'text-red-600') : ''}>
                          {realizedPnLValue !== 0 ? `${realizedPnLValue > 0 ? '+' : ''}${formatCurrency(realizedPnLValue.toString())}` : t('common.emDash')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{t('overview.performance.labels.unrealized')}</span>
                        <span className={unrealizedPnLValue !== 0 ? (unrealizedPnLValue > 0 ? 'text-green-600' : 'text-red-600') : ''}>
                          {unrealizedPnLValue !== 0 ? `${unrealizedPnLValue > 0 ? '+' : ''}${formatCurrency(unrealizedPnLValue.toString())}` : t('common.emDash')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{t('overview.performance.labels.fees')}</span>
                        <span className={totalFeesValue > 0 ? 'text-red-600' : ''}>
                          {totalFeesValue > 0 ? `-${formatCurrency(totalFeesValue.toString())}` : t('common.emDash')}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    {t('overview.attachments.title')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {trade.files && trade.files.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {trade.files.map((file) => {
                        const isImage = file.mimeType?.startsWith('image/');
                        const label = file.originalName || t('overview.attachments.fallbackName');

                        return (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => handleAttachmentClick(file)}
                            className="group flex flex-col rounded-lg border border-dashed p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 hover:border-primary hover:bg-primary/5"
                          >
                            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-md border bg-muted/40">
                              {isImage ? (
                                <Image
                                  src={file.fileUrl}
                                  alt={label}
                                  fill
                                  className="object-cover transition duration-200 group-hover:scale-105"
                                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                />
                              ) : (
                                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                  <ImageIcon className="h-6 w-6" />
                                  <span className="text-xs">{t('overview.attachments.previewUnavailable')}</span>
                                </div>
                              )}
                            </div>
                            <div className="mt-3 flex items-start justify-between gap-2 text-sm">
                              <div className="min-w-0">
                                <p className="font-medium leading-tight line-clamp-1">{label}</p>
                                <p className="text-muted-foreground text-xs">{formatFileSize(Number(file.fileSize ?? 0))}</p>
                              </div>
                              <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                      <ImageIcon className="w-5 h-5" />
                      <span>{t('overview.attachments.empty')}</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Dialog open={attachmentModalOpen} onOpenChange={handleAttachmentModalChange}>
                <DialogContent className="sm:max-w-3xl">
                  <DialogHeader>
                    <DialogTitle>{selectedAttachment?.originalName || t('overview.attachments.fallbackName')}</DialogTitle>
                    {selectedAttachment && (
                      <DialogDescription>
                        {formatFileSize(Number(selectedAttachment.fileSize ?? 0))}
                      </DialogDescription>
                    )}
                  </DialogHeader>
                  {selectedAttachment?.mimeType?.startsWith('image/') ? (
                    <div className="relative max-h-[70vh] min-h-[400px] overflow-auto">
                      <Image
                        src={selectedAttachment.fileUrl}
                        alt={selectedAttachment.originalName || t('overview.attachments.fallbackName')}
                        fill
                        className="rounded-md object-contain"
                        sizes="(max-width: 768px) 100vw, 80vw"
                      />
                    </div>
                  ) : (
                    <div className="rounded-md border border-dashed bg-muted/30 p-6 text-center text-sm text-muted-foreground">
                      {t('overview.attachments.previewUnavailable')}
                    </div>
                  )}
                  {selectedAttachment && (
                    <DialogFooter>
                      <Button asChild>
                        <a href={selectedAttachment.fileUrl} target="_blank" rel="noopener noreferrer">
                          {t('overview.attachments.openInNewTab')}
                        </a>
                      </Button>
                    </DialogFooter>
                  )}
                </DialogContent>
              </Dialog>

              {trade.takeProfitLevels && trade.takeProfitLevels.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      {t('overview.takeProfit.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {trade.takeProfitLevels.map((tp) => (
                        <div
                          key={tp.id}
                          className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <Badge variant="outline">{t('overview.takeProfit.levelLabel', { level: tp.level })}</Badge>
                            <div>
                              <p className="font-medium">{formatCurrency(tp.price)}</p>
                              <p className="text-sm text-muted-foreground">
                                {t('overview.takeProfit.quantity', { quantity: parseFloat(tp.quantity).toString() })}
                              </p>
                            </div>
                          </div>
                          <div className="text-left sm:text-right">
                            {tp.isHit ? (
                              <Badge variant="default" className="bg-green-600">
                                {t('overview.takeProfit.hit', { price: formatCurrency(tp.actualPrice || tp.price) })}
                              </Badge>
                            ) : (
                              <Badge variant="secondary">{t('overview.takeProfit.pending')}</Badge>
                            )}
                            {tp.hitTime && (
                              <p className="mt-1 text-xs text-muted-foreground">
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

              {trade.manualCloses && trade.manualCloses.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <X className="w-4 h-4" />
                      {t('overview.manualCloses.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {trade.manualCloses.map((mc, index) => (
                        <div
                          key={mc.id}
                          className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="border-blue-600 text-blue-600">
                              {t('overview.manualCloses.badge', { index: index + 1 })}
                            </Badge>
                            <div>
                              <p className="font-medium">{formatCurrency(mc.price)}</p>
                              <p className="text-sm text-muted-foreground">
                                {t('overview.manualCloses.quantity', { quantity: parseFloat(mc.quantity).toString() })}
                              </p>
                              {mc.reason && (
                                <p className="text-sm text-muted-foreground italic">{mc.reason}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-left sm:text-right">
                            <Badge variant="default" className="bg-blue-600">
                              {t('overview.manualCloses.closed')}
                            </Badge>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {formatters.formatTradeDate(mc.executionTime)}
                            </p>
                            {mc.pnl && parseFloat(mc.pnl) !== 0 && (
                              <p
                                className={`mt-1 text-xs font-medium ${
                                  parseFloat(mc.pnl) > 0 ? 'text-green-600' : 'text-red-600'
                                }`}
                              >
                                {t('overview.manualCloses.pnl', {
                                  value: `${parseFloat(mc.pnl) > 0 ? '+' : ''}${formatCurrency(mc.pnl)}`
                                })}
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
              {trade.entries && trade.entries.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      {t('entries.title')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {trade.entries.map((entry) => (
                        <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <Badge variant={entry.type === 'ENTRY' ? 'default' : 'secondary'}>
                              {getEntryTypeLabel(entry.type)}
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
                                {t('entries.fees', { value: formatCurrency(entry.fees) })}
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
                    {t('entries.empty')}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="journal" className="space-y-6">
              {trade.journal ? (
                <div className="space-y-6">
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                    <Card className="h-full">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          {t('journal.narrative.title')}
                        </CardTitle>
                        <CardDescription>
                          {t('journal.narrative.description')}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        {trade.journal.journalEntry ? (
                          <div className="rounded-lg border border-border/60 bg-background p-4 shadow-sm">
                            <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                              {trade.journal.journalEntry}
                            </p>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            {t('journal.narrative.empty')}
                          </p>
                        )}

                        {trade.journal.lessonsLearned && (
                          <div className="rounded-lg border-l-4 border-blue-400 bg-blue-50/80 p-4 text-sm dark:border-blue-700 dark:bg-blue-950/30">
                            <div className="flex items-start gap-3">
                              <BookOpen className="mt-0.5 h-5 w-5 text-blue-500 dark:text-blue-300" />
                              <div>
                                <p className="font-medium text-blue-700 dark:text-blue-200">{t('journal.lessons.title')}</p>
                                <p className="mt-2 text-muted-foreground whitespace-pre-wrap">
                                  {trade.journal.lessonsLearned}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <div className="space-y-6">
                      {(journalQuickNoteLines?.length || trade.journal.quickNotes) && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <FileText className="w-4 h-4" />
                              {t('journal.quickNotes.title')}
                            </CardTitle>
                            <CardDescription className="text-sm text-muted-foreground">
                              {t('journal.quickNotes.description')}
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            {journalQuickNoteLines?.length ? (
                              <ul className="space-y-3 text-sm text-muted-foreground">
                                {journalQuickNoteLines.map((note, index) => (
                                  <li key={`${note}-${index}`} className="flex gap-3">
                                    <span className="mt-2 h-2 w-2 rounded-full bg-primary/70" />
                                    <span className="leading-relaxed whitespace-pre-wrap">{note}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <div className="rounded-lg bg-muted/40 p-4 text-sm text-muted-foreground whitespace-pre-wrap">
                                {trade.journal.quickNotes}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )}

                      {journalHighlightCards.length > 0 && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm">
                              <Target className="w-4 h-4" />
                              {t('journal.focus.title')}
                            </CardTitle>
                            <CardDescription>
                              {t('journal.focus.description')}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {journalHighlightCards.map((highlight) => (
                              <div
                                key={highlight.key}
                                className={`rounded-lg border ${highlight.borderClass} ${highlight.backgroundClass} p-4`}
                              >
                                <div className="flex items-start gap-3">
                                  <highlight.icon className={`h-5 w-5 ${highlight.textClass}`} />
                                  <div>
                                    <p className={`text-sm font-semibold ${highlight.textClass}`}>{highlight.title}</p>
                                    <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">
                                      {highlight.body}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <div className="space-y-4">
                      <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                        <BookOpen className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <h3 className="text-lg font-medium mb-1">{t('journal.empty.title')}</h3>
                        <p className="text-sm text-muted-foreground">{t('journal.empty.description')}</p>
                      </div>
                      <Button onClick={handleOpenEditModal}>
                        <Edit className="w-4 h-4 mr-2" />
                        {t('journal.empty.cta')}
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
                  {t('playbooks.title')}
                </h3>
                {isPlaybookEditing ? (
                  <div className="flex gap-2">
                    <Button onClick={handleSavePlaybooks} size="sm">
                      {t('playbooks.actions.save')}
                    </Button>
                    <Button variant="outline" onClick={handlePlaybookEditToggle} size="sm">
                      {t('playbooks.actions.cancel')}
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" onClick={handlePlaybookEditToggle} size="sm">
                    <Edit className="w-4 h-4 mr-2" />
                    {t('playbooks.actions.edit')}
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
                                {tradePlaybook.overallCompliance ? t('playbooks.status.compliant') : t('playbooks.status.nonCompliant')}
                              </Badge>
                            )}
                            <Badge variant="outline">
                              {tradePlaybook.playbook.successRate
                                ? t('playbooks.status.successRate', { value: tradePlaybook.playbook.successRate })
                                : t('playbooks.status.noData')}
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
                            <p className="text-sm font-medium text-muted-foreground mb-1">{t('playbooks.compliance.notesLabel')}</p>
                            <p className="text-sm">{tradePlaybook.complianceNotes}</p>
                          </div>
                        )}
                        {tradePlaybook.ruleCompletions && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-2">{t('playbooks.compliance.ruleCompletionsLabel')}</p>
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
                    <p className="text-muted-foreground mb-4">{t('playbooks.empty')}</p>
                    <Button variant="outline" onClick={handlePlaybookEditToggle}>
                      <Plus className="w-4 h-4 mr-2" />
                      {t('playbooks.actions.add')}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="psychology" className="space-y-6">
              {trade.psychology ? (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Brain className="w-4 h-4" />
                        {t('psychology.mindset.title')}
                      </CardTitle>
                      <CardDescription className="text-sm text-muted-foreground">
                        {t('psychology.mindset.description')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4 sm:grid-cols-3">
                        {typeof confidenceLevel === 'number' && (
                          <div className="flex flex-col justify-between rounded-xl border border-border/60 bg-background p-4 shadow-sm">
                            <div>
                              <div className="flex items-center justify-between text-xs font-medium uppercase text-muted-foreground">
                                <span>{t('psychology.mindset.confidenceLabel')}</span>
                                <span>{confidenceLevel}/10</span>
                              </div>
                              <p className="mt-2 text-3xl font-semibold text-primary">{confidenceLevel}/10</p>
                              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-primary transition-all"
                                  style={{ width: `${Math.min(Math.max(confidenceLevel, 0), 10) * 10}%` }}
                                />
                              </div>
                            </div>
                            {confidenceCopy && (
                              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                                {confidenceCopy}
                              </p>
                            )}
                          </div>
                        )}

                        {psychologyDisciplineStates
                          .filter((state) => state.value !== null && state.value !== undefined)
                          .map((state) => {
                            const isPositive = Boolean(state.value);
                            const badgeLabel = isPositive ? state.badgePositive : state.badgeNegative;
                            const toneClasses = isPositive
                              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/10'
                              : 'border-rose-200 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/10';

                            return (
                              <div
                                key={state.key}
                                className={`rounded-xl border p-4 shadow-sm ${toneClasses}`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <state.icon className="h-4 w-4 text-primary" />
                                    {state.label}
                                  </div>
                                  <Badge variant={isPositive ? 'default' : 'destructive'}>{badgeLabel}</Badge>
                                </div>
                                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                                  {isPositive ? state.positiveCopy : state.negativeCopy}
                                </p>
                              </div>
                            );
                          })}
                      </div>
                    </CardContent>
                  </Card>

                  {hasEmotionalStates && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Activity className="w-4 h-4" />
                          {t('psychology.emotions.title')}
                        </CardTitle>
                        <CardDescription className="text-sm text-muted-foreground">
                          {t('psychology.emotions.description')}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-6 sm:grid-cols-2">
                          {trade.psychology.emotionBefore && (
                            <div className="rounded-lg border border-border/60 bg-muted/40 p-4">
                              <p className="text-xs font-medium uppercase text-muted-foreground">{t('psychology.emotions.beforeLabel')}</p>
                              <p className="mt-2 text-lg font-semibold text-foreground">{trade.psychology.emotionBefore}</p>
                              <p className="mt-3 text-sm text-muted-foreground">
                                {t('psychology.emotions.beforeDescription')}
                              </p>
                            </div>
                          )}
                          {trade.psychology.emotionAfter && (
                            <div className="rounded-lg border border-border/60 bg-muted/40 p-4">
                              <p className="text-xs font-medium uppercase text-muted-foreground">{t('psychology.emotions.afterLabel')}</p>
                              <p className="mt-2 text-lg font-semibold text-foreground">{trade.psychology.emotionAfter}</p>
                              <p className="mt-3 text-sm text-muted-foreground">
                                {t('psychology.emotions.afterDescription')}
                              </p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {trade.psychology.marketCondition && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <BarChart3 className="w-4 h-4" />
                          {t('psychology.market.title')}
                        </CardTitle>
                        <CardDescription className="text-sm text-muted-foreground">
                          {t('psychology.market.description')}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-center">
                          <p className="text-base font-semibold text-foreground">
                            {trade.psychology.marketCondition}
                          </p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {t('psychology.market.help')}
                          </p>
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
                        <h3 className="text-lg font-medium mb-1">{t('psychology.empty.title')}</h3>
                        <p className="text-sm text-muted-foreground">{t('psychology.empty.description')}</p>
                      </div>
                      <Button onClick={handleOpenEditModal}>
                        <Edit className="w-4 h-4 mr-2" />
                        {t('psychology.empty.cta')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                {t('sidebar.snapshot.title')}
              </CardTitle>
              <CardDescription>{t('sidebar.snapshot.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between rounded-lg bg-muted/30 px-4 py-3">
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">{t('pnl.netLabel')}</p>
                  <p
                    className={`mt-2 text-2xl font-semibold ${
                      netPnLValue > 0
                        ? 'text-green-600'
                        : netPnLValue < 0
                          ? 'text-red-600'
                          : 'text-muted-foreground'
                    }`}
                  >
                    {netPnLValue > 0 ? '+' : ''}{formatCurrency(netPnLValue.toString())}
                  </p>
                </div>
                <div className="space-y-1 text-right text-xs text-muted-foreground">
                  <p>
                    {t('pnl.realizedLabel')} {realizedPnLValue !== 0 ? `${realizedPnLValue > 0 ? '+' : ''}${formatCurrency(realizedPnLValue.toString())}` : t('common.emDash')}
                  </p>
                  <p>
                    {t('pnl.unrealizedLabel')} {unrealizedPnLValue !== 0 ? `${unrealizedPnLValue > 0 ? '+' : ''}${formatCurrency(unrealizedPnLValue.toString())}` : t('common.emDash')}
                  </p>
                  <p>
                    {t('pnl.feesLabel')} {totalFeesValue > 0 ? `-${formatCurrency(totalFeesValue.toString())}` : t('common.emDash')}
                  </p>
                </div>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('sidebar.snapshot.labels.status')}</span>
                  <div className="flex items-center gap-2">{statusBadge}</div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('sidebar.snapshot.labels.duration')}</span>
                  <span>{tradeDuration}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('sidebar.snapshot.labels.opened')}</span>
                  <span className="text-right">{openDateLabel}</span>
                </div>
                {closeDateLabel && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{t('sidebar.snapshot.labels.closed')}</span>
                    <span className="text-right">{closeDateLabel}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                {t('sidebar.risk.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('overview.position.labels.stopLoss')}</span>
                <span>{trade.stopLoss ? formatCurrency(trade.stopLoss) : t('common.notSet')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('overview.position.labels.currentQuantity')}</span>
                <span>{parseFloat(trade.currentQuantity).toString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('overview.position.labels.averageEntry')}</span>
                <span>{trade.averageEntryPrice ? formatCurrency(trade.averageEntryPrice) : t('common.notAvailable')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('overview.position.labels.averageExit')}</span>
                <span>{trade.averageExitPrice ? formatCurrency(trade.averageExitPrice) : t('common.notAvailable')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('sidebar.risk.targetsHit')}</span>
                <span>{tpLevelsCount > 0 ? `${tpHitCount}/${tpLevelsCount}` : t('sidebar.risk.noTargets')}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                {t('sidebar.playbooks.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('sidebar.playbooks.linked')}</span>
                <span className="font-medium">{activePlaybookCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('sidebar.playbooks.compliant')}</span>
                <span className="font-medium">{compliantPlaybookCount}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setActiveTab('playbooks');
                  if (!isPlaybookEditing) {
                    handlePlaybookEditToggle();
                  }
                }}
              >
                {t('sidebar.playbooks.manageButton')}
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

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