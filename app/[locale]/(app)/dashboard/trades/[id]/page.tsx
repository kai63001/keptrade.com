'use client';

import { useState, useEffect, useCallback, ChangeEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useUserTimePreferencesWithFormatters } from '@/hooks/useUserTimePreferences';
import { useConvertDateTime } from '@/hooks/useDateTimeInput';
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
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SymbolSelector } from '@/components/trades/symbol-selector';
import { TradeTypeSelector } from '@/components/trades/trade-type-selector';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { EmotionTracker } from '@/components/trades/emotion-tracker';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';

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
  notes: string | null;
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

interface TargetEditor {
  id: string;
  price: string;
  amount: string;
  datetime: Date | null;
  isPending: boolean;
}

interface ManualCloseEditor {
  id: string;
  price: string;
  amount: string;
  datetime: Date | null;
  isPending: boolean;
}

interface StopLossEditorState {
  price: string;
  datetime: Date | null;
  isPending: boolean;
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
  const { formatForDateTimeLocal } = useConvertDateTime();

  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isPlaybookEditing, setIsPlaybookEditing] = useState(false);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [selectedPlaybookIds, setSelectedPlaybookIds] = useState<string[]>([]);
  const [ruleCompletionData, setRuleCompletionData] = useState<RuleCompletionData[]>([]);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [slCloseModalOpen, setSlCloseModalOpen] = useState(false);
  const [tpCloseModalOpen, setTpCloseModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [editSymbol, setEditSymbol] = useState('');
  const [editTradeType, setEditTradeType] = useState<'BUY' | 'SELL'>('BUY');
  const [editEntryPrice, setEditEntryPrice] = useState('');
  const [editQuantity, setEditQuantity] = useState('');
  const [editExecutionTime, setEditExecutionTime] = useState<Date>(new Date());
  const [editStopLoss, setEditStopLoss] = useState<StopLossEditorState>({
    price: '',
    datetime: null,
    isPending: true,
  });
  const [editTargets, setEditTargets] = useState<TargetEditor[]>([]);
  const [editManualCloses, setEditManualCloses] = useState<ManualCloseEditor[]>([]);
  const [editNotes, setEditNotes] = useState('');
  const [newAttachments, setNewAttachments] = useState<File[]>([]);
  const [newAttachmentPreviews, setNewAttachmentPreviews] = useState<string[]>([]);
  const [attachmentsToRemove, setAttachmentsToRemove] = useState<string[]>([]);
  const [editPsychologyForm, setEditPsychologyForm] = useState({
    emotionBefore: '',
    emotionAfter: '',
    confidenceLevel: '5',
    wasPlanned: 'true',
    followedRules: 'true',
    marketCondition: '',
  });

  const resetEditState = (sourceTrade: TradeDetail | null) => {
    if (!sourceTrade) {
      return;
    }
    const existingConfidence = sourceTrade.psychology?.confidenceLevel;
    const normalizedConfidence =
      typeof existingConfidence === 'number' && Number.isFinite(existingConfidence)
        ? String(Math.min(Math.max(existingConfidence, 1), 10))
        : '5';
    setEditSymbol(sourceTrade.symbol ?? '');
    setEditTradeType(sourceTrade.type);
    setEditEntryPrice(sourceTrade.averageEntryPrice ?? '');
    setEditQuantity(sourceTrade.initialQuantity ?? '');
    setEditExecutionTime(sourceTrade.openTime ? new Date(sourceTrade.openTime) : new Date());
    setEditStopLoss({
      price: sourceTrade.stopLoss ?? '',
      datetime: sourceTrade.status === 'CANCELLED' && sourceTrade.closeTime ? new Date(sourceTrade.closeTime) : null,
      isPending: !(sourceTrade.status === 'CANCELLED' && Boolean(sourceTrade.closeTime)),
    });
    setEditTargets(
      (sourceTrade.takeProfitLevels ?? []).map((tp, index) => ({
        id: tp.id ?? `tp-${index}`,
        price: tp.price ?? '',
        amount: tp.quantity ?? '',
        datetime: tp.isHit && tp.hitTime ? new Date(tp.hitTime) : null,
        isPending: !tp.isHit,
      }))
    );
    setEditManualCloses(
      (sourceTrade.manualCloses ?? []).map((mc, index) => ({
        id: mc.id ?? `mc-${index}`,
        price: mc.price ?? '',
        amount: mc.quantity ?? '',
        datetime: mc.executionTime ? new Date(mc.executionTime) : null,
        isPending: false,
      }))
    );
    setEditNotes(sourceTrade.notes ?? '');

    setEditPsychologyForm({
      emotionBefore: sourceTrade.psychology?.emotionBefore ?? '',
      emotionAfter: sourceTrade.psychology?.emotionAfter ?? '',
      confidenceLevel: normalizedConfidence,
      wasPlanned: (sourceTrade.psychology?.wasPlanned ?? true) ? 'true' : 'false',
      followedRules: (sourceTrade.psychology?.followedRules ?? true) ? 'true' : 'false',
      marketCondition: sourceTrade.psychology?.marketCondition ?? '',
    });

    setNewAttachments([]);
    setNewAttachmentPreviews([]);
    setAttachmentsToRemove([]);
  };

  const generateId = () => Math.random().toString(36).slice(2);

  const addTarget = () => {
    setEditTargets((prev) => [
      ...prev,
      {
        id: generateId(),
        price: '',
        amount: '',
        datetime: null,
        isPending: true,
      },
    ]);
  };

  const removeTarget = (id: string) => {
    setEditTargets((prev) => prev.filter((target) => target.id !== id));
  };

  const updateTarget = (
    id: string,
    field: keyof TargetEditor,
    value: unknown,
  ) => {
    setEditTargets((prev) =>
      prev.map((target) => {
        if (target.id !== id) return target;

        if (field === 'datetime') {
          return { ...target, datetime: value instanceof Date ? value : null };
        }

        if (field === 'isPending') {
          const isPending = Boolean(value);
          return {
            ...target,
            isPending,
            datetime: isPending ? null : (target.datetime ?? new Date()),
          };
        }

        if (field === 'price' || field === 'amount') {
          return { ...target, [field]: typeof value === 'string' ? value : '' };
        }

        return target;
      }),
    );
  };

  const addManualClose = () => {
    setEditManualCloses((prev) => [
      ...prev,
      {
        id: generateId(),
        price: '',
        amount: '',
        datetime: new Date(),
        isPending: false,
      },
    ]);
  };

  const removeManualClose = (id: string) => {
    setEditManualCloses((prev) => prev.filter((close) => close.id !== id));
  };

  const updateManualClose = (
    id: string,
    field: keyof ManualCloseEditor,
    value: unknown,
  ) => {
    setEditManualCloses((prev) =>
      prev.map((close) => {
        if (close.id !== id) return close;

        if (field === 'datetime') {
          return { ...close, datetime: value instanceof Date ? value : null };
        }

        if (field === 'price' || field === 'amount') {
          return { ...close, [field]: typeof value === 'string' ? value : '' };
        }

        return close;
      }),
    );
  };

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
  };

  const formatDateTimeLocal = (date: Date | null) => {
    if (!date) return '';
    return formatForDateTimeLocal(date);
  };

  const existingAttachments = trade?.files ?? [];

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

  useEffect(() => {
    if (newAttachments.length === 0) {
      setNewAttachmentPreviews([]);
      return;
    }

    const urls = newAttachments.map((file) => URL.createObjectURL(file));
    setNewAttachmentPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newAttachments]);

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
      resetEditState(result.trade);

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
    if (!trade) return;
    resetEditState(trade);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    if (trade) {
      resetEditState(trade);
    }
    setIsEditModalOpen(false);
  };

  const handleSaveChanges = async () => {
    if (!trade) return;
    if (!editSymbol.trim() || !editEntryPrice.trim() || !editQuantity.trim()) {
      toast.error('Symbol, entry price, and quantity are required.');
      return;
    }

    try {
      setIsSavingEdit(true);
      const uniqueRemovals = Array.from(new Set(attachmentsToRemove));
      const parsedConfidence = Number.parseInt(editPsychologyForm.confidenceLevel, 10);
      const confidenceLevel = Number.isFinite(parsedConfidence)
        ? Math.min(Math.max(parsedConfidence, 0), 10)
        : null;
      const stopLossPayload = editStopLoss.price
        ? {
            price: editStopLoss.price,
            isHit: !editStopLoss.isPending && Boolean(editStopLoss.datetime),
            hitTime: !editStopLoss.isPending && editStopLoss.datetime
              ? editStopLoss.datetime.toISOString()
              : null,
          }
        : null;

      const takeProfitsPayload = editTargets
        .filter((target) => {
          const price = Number.parseFloat(target.price);
          const amount = Number.parseFloat(target.amount);
          return Number.isFinite(price) && price > 0 && Number.isFinite(amount) && amount > 0;
        })
        .map((target) => ({
          price: Number.parseFloat(target.price).toString(),
          quantity: Number.parseFloat(target.amount).toString(),
          isHit: !target.isPending && Boolean(target.datetime),
          hitTime: !target.isPending && target.datetime ? target.datetime.toISOString() : null,
          actualPrice: !target.isPending && target.datetime
            ? Number.parseFloat(target.price).toString()
            : undefined,
        }));

      const manualClosesPayload = editManualCloses
        .filter((close) => {
          const price = Number.parseFloat(close.price);
          const amount = Number.parseFloat(close.amount);
          return Number.isFinite(price) && price > 0 && Number.isFinite(amount) && amount > 0 && close.datetime;
        })
        .map((close) => ({
          price: Number.parseFloat(close.price).toString(),
          quantity: Number.parseFloat(close.amount).toString(),
          fees: '0',
          executionTime: close.datetime ? close.datetime.toISOString() : undefined,
          reason: 'Manual close',
          notes: null,
        }));

      const payload = {
        symbol: editSymbol.trim().toUpperCase(),
        type: editTradeType,
        quantity: editQuantity.trim(),
        entryPrice: editEntryPrice.trim(),
        executionTime: editExecutionTime ? editExecutionTime.toISOString() : new Date().toISOString(),
        stopLoss: stopLossPayload,
        takeProfits: takeProfitsPayload,
        manualCloses: manualClosesPayload,
        notes: editNotes.trim() || null,
        removeFileIds: uniqueRemovals,
        psychology: {
          emotionBefore: editPsychologyForm.emotionBefore.trim() || null,
          emotionAfter: editPsychologyForm.emotionAfter.trim() || null,
          confidenceLevel,
          wasPlanned: editPsychologyForm.wasPlanned === 'true',
          followedRules: editPsychologyForm.followedRules === 'true',
          marketCondition: editPsychologyForm.marketCondition.trim() || null,
        },
      };

      const formData = new FormData();
      formData.append('payload', JSON.stringify(payload));

      newAttachments.forEach((file) => {
        formData.append('screenshots', file);
      });

      const response = await fetch(`/api/trades/${tradeId}`, {
        method: 'PUT',
        body: formData,
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success('Trade updated successfully!');
        handleCloseEditModal();
        fetchTradeDetail(); // Refresh trade data
      } else {
        throw new Error(result.error || 'Failed to update trade');
      }
    } catch (err) {
      console.error('Error updating trade:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to update trade');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleAttachmentUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    setNewAttachments((prev) => [...prev, ...files]);
    event.target.value = '';
  };

  const handleRemoveNewAttachment = (index: number) => {
    setNewAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleToggleExistingAttachment = (fileId: string) => {
    setAttachmentsToRemove((prev) =>
      prev.includes(fileId)
        ? prev.filter((id) => id !== fileId)
        : [...prev, fileId]
    );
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
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">
            <BarChart3 className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="entries">
            <Activity className="w-4 h-4 mr-2" />
            Entries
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
                <p>{trade.averageEntryPrice ? `$${parseFloat(trade.averageEntryPrice).toFixed(2)}` : 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Exit Price</p>
                <p>{trade.averageExitPrice ? `$${parseFloat(trade.averageExitPrice).toFixed(2)}` : 'N/A'}</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Stop Loss</p>
              {trade.stopLoss ? (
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

            {/* Notes */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Trade Notes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <Label htmlFor="notes" className="text-sm font-medium text-muted-foreground mb-2">Notes</Label>
                  {trade.notes ? (
                    <p className="text-sm mt-1 whitespace-pre-wrap">{trade.notes}</p>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">No notes added</p>
                  )}
                </div>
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
                {existingAttachments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No attachments yet. Add screenshots or supporting images to enrich this trade.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {existingAttachments.map((file) => (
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
                          <p className="font-medium">${parseFloat(mc.price).toFixed(2)}</p>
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
                            P&L: {parseFloat(mc.pnl) > 0 ? '+' : ''}${parseFloat(mc.pnl).toFixed(2)}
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
                            {parseFloat(entry.quantity).toString()} @ ${parseFloat(entry.price).toFixed(2)}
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
          ) : (
            <Card>
              <CardContent className="text-center py-8 text-muted-foreground">
                No trade entries recorded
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
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-4 h-4" />
                  Trading Psychology Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {trade.psychology.emotionBefore && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Emotion Before</p>
                      <Badge variant="outline" className="mt-1">{trade.psychology.emotionBefore}</Badge>
                    </div>
                  )}
                  {trade.psychology.emotionAfter && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Emotion After</p>
                      <Badge variant="outline" className="mt-1">{trade.psychology.emotionAfter}</Badge>
                    </div>
                  )}
                  {trade.psychology.confidenceLevel && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Confidence Level</p>
                      <p className="font-medium">{trade.psychology.confidenceLevel}/10</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Was Planned</p>
                    <Badge variant={trade.psychology.wasPlanned ? 'default' : 'destructive'} className="mt-1">
                      {trade.psychology.wasPlanned ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Followed Rules</p>
                    <Badge variant={trade.psychology.followedRules ? 'default' : 'destructive'} className="mt-1">
                      {trade.psychology.followedRules ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  {trade.psychology.marketCondition && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Market Condition</p>
                      <Badge variant="outline" className="mt-1">{trade.psychology.marketCondition}</Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-8 text-muted-foreground">
                No psychology data recorded for this trade
              </CardContent>
            </Card>
          )}
      </TabsContent>
      </Tabs>

      <Dialog open={isEditModalOpen} onOpenChange={(open) => {
        if (!open) {
          handleCloseEditModal();
        }
      }}>
      <DialogContent className="max-w-6xl max-h-[95vh] w-full sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle>Edit Trade</DialogTitle>
            <DialogDescription>
              Update trade metadata, emotional context, and attachments for this entry.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[65vh] overflow-y-auto pr-1 space-y-6 scroll-smooth">
                        <section className="space-y-4">
              <div>
                <h3 className="text-base font-semibold">Trade Basics</h3>
                <p className="text-sm text-muted-foreground">
                  Update the core details for this trade entry.
                </p>
              </div>
              <div className="space-y-4">
                <SymbolSelector
                  value={editSymbol}
                  onChange={(newSymbol) => {
                    setEditSymbol(newSymbol);
                  }}
                />
                <TradeTypeSelector value={editTradeType} onChange={setEditTradeType} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-entry-price">Entry Price</Label>
                    <Input
                      id="edit-entry-price"
                      type="number"
                      step="0.00001"
                      value={editEntryPrice}
                      onChange={(e) => setEditEntryPrice(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-quantity">Quantity</Label>
                    <Input
                      id="edit-quantity"
                      type="number"
                      step="0.0001"
                      value={editQuantity}
                      onChange={(e) => setEditQuantity(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-execution-time">Execution Time</Label>
                  <Input
                    id="edit-execution-time"
                    type="datetime-local"
                    value={formatDateTimeLocal(editExecutionTime)}
                    onChange={(e) => setEditExecutionTime(e.target.value ? new Date(e.target.value) : new Date())}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Stop Loss</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Input
                      type="number"
                      step="0.00001"
                      placeholder="1.2345"
                      value={editStopLoss.price}
                      onChange={(e) => setEditStopLoss((prev) => ({ ...prev, price: e.target.value }))}
                    />
                    <div className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 p-3">
                      <div>
                        <p className="text-sm font-medium">Mark as hit</p>
                        <p className="text-xs text-muted-foreground">Toggle if the stop loss has already executed.</p>
                      </div>
                      <Switch
                        checked={!editStopLoss.isPending}
                        onCheckedChange={(checked) =>
                          setEditStopLoss((prev) => ({
                            ...prev,
                            isPending: !checked,
                            datetime: checked ? (prev.datetime ?? new Date()) : null,
                          }))
                        }
                        aria-label="Toggle stop loss execution status"
                      />
                    </div>
                  </div>
                  {!editStopLoss.isPending && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="edit-stoploss-time">Execution Time</Label>
                        <Input
                          id="edit-stoploss-time"
                          type="datetime-local"
                          value={formatDateTimeLocal(editStopLoss.datetime)}
                          onChange={(e) =>
                            setEditStopLoss((prev) => ({
                              ...prev,
                              datetime: e.target.value ? new Date(e.target.value) : null,
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">Leave the price blank to remove the stop loss.</p>
                </div>
                <div>
                  <Label htmlFor="edit-notes">Notes</Label>
                  <Textarea
                    id="edit-notes"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    rows={4}
                    placeholder="Add context or journal notes for this trade"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Take Profit Targets
                </h3>
                <Button type="button" onClick={addTarget} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add target
                </Button>
              </div>
              {editTargets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No targets yet. Add planned take profit levels to mirror the original entry.</p>
              ) : (
                <div className="space-y-3">
                  {editTargets.map((target, index) => (
                    <div key={target.id} className="space-y-3 rounded-lg border border-green-200 dark:border-green-800 p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Target {index + 1}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTarget(target.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <Label>Price</Label>
                          <Input
                            type="number"
                            step="0.00001"
                            value={target.price}
                            onChange={(e) => updateTarget(target.id, 'price', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Quantity</Label>
                          <Input
                            type="number"
                            step="0.0001"
                            value={target.amount}
                            onChange={(e) => updateTarget(target.id, 'amount', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 p-3">
                        <div>
                          <p className="text-sm font-medium">Mark as hit</p>
                          <p className="text-xs text-muted-foreground">Toggle if this target has already been executed.</p>
                        </div>
                        <Switch
                          checked={!target.isPending}
                          onCheckedChange={(checked) => updateTarget(target.id, 'isPending', !checked)}
                          aria-label="Toggle take profit execution status"
                        />
                      </div>
                      {!target.isPending && (
                        <div>
                          <Label>Execution Time</Label>
                          <Input
                            type="datetime-local"
                            value={formatDateTimeLocal(target.datetime)}
                            onChange={(e) =>
                              updateTarget(
                                target.id,
                                'datetime',
                                e.target.value ? new Date(e.target.value) : null,
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Manual Closes
                </h3>
                <Button type="button" onClick={addManualClose} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add manual close
                </Button>
              </div>
              {editManualCloses.length === 0 ? (
                <p className="text-sm text-muted-foreground">Track any manual exits associated with this trade.</p>
              ) : (
                <div className="space-y-3">
                  {editManualCloses.map((close, index) => (
                    <div key={close.id} className="space-y-3 rounded-lg border border-blue-200 dark:border-blue-800 p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Manual Close {index + 1}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeManualClose(close.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <Label>Price</Label>
                          <Input
                            type="number"
                            step="0.00001"
                            value={close.price}
                            onChange={(e) => updateManualClose(close.id, 'price', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Quantity</Label>
                          <Input
                            type="number"
                            step="0.0001"
                            value={close.amount}
                            onChange={(e) => updateManualClose(close.id, 'amount', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Execution Time</Label>
                          <Input
                            type="datetime-local"
                            value={formatDateTimeLocal(close.datetime)}
                            onChange={(e) =>
                              updateManualClose(
                                close.id,
                                'datetime',
                                e.target.value ? new Date(e.target.value) : null,
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div>
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  Emotional Snapshot
                </h3>
                <p className="text-sm text-muted-foreground">
                  Capture how you felt before and after the trade to refine your playbook.
                </p>
              </div>

              <EmotionTracker
                emotionBefore={editPsychologyForm.emotionBefore}
                onEmotionBeforeChange={(value) =>
                  setEditPsychologyForm((prev) => ({ ...prev, emotionBefore: value }))
                }
                emotionAfter={editPsychologyForm.emotionAfter}
                onEmotionAfterChange={(value) =>
                  setEditPsychologyForm((prev) => ({ ...prev, emotionAfter: value }))
                }
                confidenceLevel={editPsychologyForm.confidenceLevel}
                onConfidenceLevelChange={(value) =>
                  setEditPsychologyForm((prev) => ({ ...prev, confidenceLevel: value }))
                }
                wasPlanned={editPsychologyForm.wasPlanned}
                onWasPlannedChange={(value) =>
                  setEditPsychologyForm((prev) => ({ ...prev, wasPlanned: value }))
                }
                followedRules={editPsychologyForm.followedRules}
                onFollowedRulesChange={(value) =>
                  setEditPsychologyForm((prev) => ({ ...prev, followedRules: value }))
                }
                marketCondition={editPsychologyForm.marketCondition}
                onMarketConditionChange={(value) =>
                  setEditPsychologyForm((prev) => ({ ...prev, marketCondition: value }))
                }
              />
            </section>

            <section className="space-y-4">
              <div>
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Attachments
                </h3>
                <p className="text-sm text-muted-foreground">
                  Manage screenshots associated with this trade. Files marked for removal are deleted after saving.
                </p>
              </div>

              {existingAttachments.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {existingAttachments.map((file) => {
                    const markedForRemoval = attachmentsToRemove.includes(file.id);
                    return (
                      <div
                        key={file.id}
                        className={`relative overflow-hidden rounded-lg border transition-all ${markedForRemoval ? 'border-red-400 ring-2 ring-red-400/50 opacity-70' : 'border-neutral-200 dark:border-neutral-700'}`}
                      >
                        <a href={file.fileUrl} target="_blank" rel="noreferrer" className="block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={file.fileUrl}
                            alt={file.originalName || 'Trade attachment'}
                            className="h-36 w-full object-cover"
                          />
                        </a>
                        <div className="p-2 space-y-1 text-xs bg-neutral-50 dark:bg-neutral-900/60">
                          <p className="font-medium truncate">{file.originalName || 'Attachment'}</p>
                          <p className="text-neutral-500 dark:text-neutral-400">
                            {formatFileSize(Number(file.fileSize ?? 0))}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleExistingAttachment(file.id)}
                          className="absolute top-2 right-2 rounded-full bg-neutral-900/80 px-2 py-1 text-[11px] font-medium text-white shadow hover:bg-neutral-900"
                        >
                          {markedForRemoval ? 'Undo' : 'Remove'}
                        </button>
                        {markedForRemoval && (
                          <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold uppercase text-red-900 dark:text-red-200 bg-red-500/10">
                            Will remove
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No current attachments.</p>
              )}

              {newAttachmentPreviews.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {newAttachmentPreviews.map((preview, index) => {
                    const file = newAttachments[index];
                    return (
                      <div
                        key={`new-attachment-${index}`}
                        className="relative overflow-hidden rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-100/80 dark:bg-neutral-900/40"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={preview}
                          alt={file?.name || 'New attachment'}
                          className="h-36 w-full object-cover"
                        />
                        <div className="p-2 space-y-1 text-xs">
                          <p className="font-medium truncate">{file?.name || 'New attachment'}</p>
                          <p className="text-neutral-500 dark:text-neutral-400">Pending upload</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveNewAttachment(index)}
                          className="absolute top-2 right-2 rounded-full bg-red-500 px-2 py-1 text-[11px] font-medium text-white shadow hover:bg-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-2 border-dashed border-neutral-300 dark:border-neutral-700 rounded-lg p-6 text-center">
                <label htmlFor="trade-attachment-upload" className="flex flex-col items-center gap-2 cursor-pointer">
                  <Upload className="h-6 w-6 text-neutral-400" />
                  <span className="text-sm font-medium text-neutral-900 dark:text-neutral-50">
                    Upload new screenshots
                  </span>
                  <span className="text-xs text-muted-foreground">WEBP, PNG, or JPG up to 10MB each</span>
                  <input
                    id="trade-attachment-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={handleAttachmentUpload}
                  />
                </label>
              </div>
            </section>
          </div>
          <DialogFooter className="gap-2 sm:gap-3">
            <Button variant="outline" onClick={handleCloseEditModal} disabled={isSavingEdit}>
              Cancel
            </Button>
            <Button onClick={handleSaveChanges} disabled={isSavingEdit}>
              {isSavingEdit ? 'Saving…' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
