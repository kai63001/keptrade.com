'use client';

import * as React from 'react';
import { CalendarIcon, Plus, Trash2, Upload, Clock, DollarSign } from 'lucide-react';
import { useDateTimeInput, useConvertDateTime } from '@/hooks/useDateTimeInput';
import { useUserTimePreferencesWithFormatters } from '@/hooks/useUserTimePreferences';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { formatCurrency } from '@/lib/currency-format';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { useActivePortfolio } from '@/store/portfolio-store';
import { toast } from 'sonner';
import { useTriggerDashboardUpdate } from '@/hooks/use-dashboard-data';
import { useUserPlan } from '@/hooks/useUserPlan';
import { SymbolSelector } from './symbol-selector';
import { TradeTypeSelector } from './trade-type-selector';
import { EmotionTracker } from './emotion-tracker';
import { PlaybookRuleChecklist } from './playbook-rule-checklist';
import { type SymbolData } from '@/lib/data/symbols';
import { type Playbook } from '@/lib/db/schema';
import { Crown } from 'lucide-react';

interface RuleCompletionData {
  ruleId: string;
  completed: boolean;
  note?: string;
}

interface AddTradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface Target {
  id: string;
  price: string;
  amount: string;
  datetime: Date | null;
  isPending: boolean;
}

interface StopLoss {
  price: string;
  datetime: Date | null;
  isPending: boolean;
}

interface ManualClose {
  id: string;
  price: string;
  amount: string;
  datetime: Date | null;
  isPending: boolean;
}


export function AddTradeModal({ open, onOpenChange, onSuccess }: AddTradeModalProps) {
  const t = useTranslations('trades.modal');
  const { formatters } = useUserTimePreferencesWithFormatters();
  const { formatForDateTimeLocal, toUtc } = useConvertDateTime();

  // Portfolio integration
  const activePortfolio = useActivePortfolio();

  // Real-time updates
  const { triggerRefresh } = useTriggerDashboardUpdate();

  // User plan for feature restrictions
  const { data: userPlan, isLoading: planLoading } = useUserPlan();

  // Check if user can upload images
  const canUploadImages = userPlan?.limits?.canUploadImages || false;
  
  // Loading state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<string[]>([]);
  
  // Basic trade info
  const [symbol, setSymbol] = React.useState('');
  const [symbolData, setSymbolData] = React.useState<SymbolData | null>(null);
  const [tradeType, setTradeType] = React.useState<'BUY' | 'SELL'>('BUY');
  const [fee, setFee] = React.useState('');

  // Order info (moved from basic info)
  const [entryPrice, setEntryPrice] = React.useState('');
  const [quantity, setQuantity] = React.useState('');

  // Clear validation errors when key form fields change
  React.useEffect(() => {
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
  }, [symbol, tradeType, fee, entryPrice, quantity, validationErrors.length]);
  const executionTimeInput = useDateTimeInput(new Date());

  // Stop loss
  const [stopLoss, setStopLoss] = React.useState<StopLoss>({
    price: '',
    datetime: new Date(),
    isPending: true
  });

  // Multi-target system
  const [targets, setTargets] = React.useState<Target[]>([
    { id: '1', price: '', amount: '', datetime: new Date(), isPending: true }
  ]);

  // Multi-manual close system - Manual closes are never pending, they represent actual executed closes
  const [manualCloses, setManualCloses] = React.useState<ManualClose[]>([]);

  // Journal and emotional tracking
  const [uploadedImages, setUploadedImages] = React.useState<File[]>([]);
  
  // Playbook system
  const [selectedPlaybookIds, setSelectedPlaybookIds] = React.useState<string[]>([]);
  const [playbooks, setPlaybooks] = React.useState<Playbook[]>([]);
  const [ruleCompletionData, setRuleCompletionData] = React.useState<RuleCompletionData[]>([]);
  
  // Emotional tracking
  const [emotionBefore, setEmotionBefore] = React.useState('');
  const [emotionAfter, setEmotionAfter] = React.useState('');
  const [confidenceLevel, setConfidenceLevel] = React.useState('5');
  const [wasPlanned, setWasPlanned] = React.useState('true');
  const [followedRules, setFollowedRules] = React.useState('true');
  const [marketCondition, setMarketCondition] = React.useState('');
  
  // Journal specific fields
  const [journalEntry, setJournalEntry] = React.useState('');
  const [quickNotes, setQuickNotes] = React.useState('');
  const [lessonsLearned, setLessonsLearned] = React.useState('');
  const [whatWentWell, setWhatWentWell] = React.useState('');
  const [whatToImprove, setWhatToImprove] = React.useState('');

  // UI states
  const [activeSection, setActiveSection] = React.useState('basic');
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);

  // Fetch playbooks when modal opens
  React.useEffect(() => {
    if (open && activePortfolio) {
      fetchPlaybooks();
    }
  }, [open, activePortfolio]);

  const fetchPlaybooks = async () => {
    try {
      const response = await fetch('/api/playbooks');
      if (response.ok) {
        const data = await response.json();
        setPlaybooks(data.playbooks || []);
      }
    } catch (error) {
      console.error('Error fetching playbooks:', error);
    }
  };


  // Add new target
  const addTarget = () => {
    const newTarget: Target = {
      id: Date.now().toString(),
      price: '',
      amount: '',
      datetime: new Date(),
      isPending: true
    };
    setTargets([...targets, newTarget]);
  };

  // Remove target
  const removeTarget = (id: string) => {
    setTargets(targets.filter(target => target.id !== id));
  };

  // Update target
  const updateTarget = (id: string, field: keyof Target, value: unknown) => {
    setTargets(targets.map(target => 
      target.id === id ? { ...target, [field]: value } : target
    ));
  };

  // Add new manual close
  const addManualClose = () => {
    const newManualClose: ManualClose = {
      id: Date.now().toString(),
      price: '',
      amount: '',
      datetime: new Date(),
      isPending: false  // Manual closes are always executed, never pending
    };
    setManualCloses([...manualCloses, newManualClose]);
  };

  // Remove manual close
  const removeManualClose = (id: string) => {
    setManualCloses(manualCloses.filter(manualClose => manualClose.id !== id));
  };

  // Update manual close
  const updateManualClose = (id: string, field: keyof ManualClose, value: unknown) => {
    setManualCloses(manualCloses.map(manualClose => 
      manualClose.id === id ? { ...manualClose, [field]: value } : manualClose
    ));
  };

  // Handle image upload
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!canUploadImages && !planLoading) {
      setShowUpgradeModal(true);
      return;
    }
    const files = Array.from(event.target.files || []);
    setUploadedImages([...uploadedImages, ...files]);
  };

  // Remove uploaded image
  const removeImage = (index: number) => {
    setUploadedImages(uploadedImages.filter((_, i) => i !== index));
  };

  // Convert rule completion data from component format to API format
  const convertRuleCompletionDataForAPI = (playbookIds: string[], ruleData: RuleCompletionData[]) => {
    return playbookIds.map(playbookId => {
      // Find all rule completions for this playbook
      // The ruleId format from PlaybookRuleChecklist is: `${playbookId}-${groupId}-${ruleId}`
      const playbookRules = ruleData.filter(rule => rule.ruleId.startsWith(playbookId + '-'));
      
      // Convert to API format
      const completions: Record<string, boolean> = {};
      playbookRules.forEach(rule => {
        completions[rule.ruleId] = rule.completed;
      });
      
      // Calculate overall compliance
      const overallCompliance = playbookRules.length > 0 ? playbookRules.every(rule => rule.completed) : null;
      
      // Get notes from first rule with a note
      const notes = playbookRules.find(rule => rule.note)?.note || null;
      
      return {
        playbookId,
        completions,
        overallCompliance,
        notes
      };
    });
  };

  // Validation function
  const validateForm = (): string[] => {
    const errors: string[] = [];

    if (!activePortfolio) {
      errors.push('No active portfolio selected');
    }

    if (!symbol.trim()) {
      errors.push('Symbol is required');
    }

    if (!tradeType) {
      errors.push('Trade type is required');
    }

    if (!entryPrice) {
      errors.push('Entry price is required');
    } else if (isNaN(parseFloat(entryPrice)) || parseFloat(entryPrice) <= 0) {
      errors.push('Entry price must be a valid positive number');
    }

    if (!quantity) {
      errors.push('Quantity is required');
    } else if (isNaN(parseFloat(quantity)) || parseFloat(quantity) <= 0) {
      errors.push('Quantity must be a valid positive number');
    }

    // Validate fee if provided
    if (fee && (isNaN(parseFloat(fee)) || parseFloat(fee) < 0)) {
      errors.push('Fee must be a valid positive number or zero');
    }

    // Validate take profit targets
    const totalQuantity = parseFloat(quantity) || 0;
    let totalExecutedTPQuantity = 0;

    targets.forEach((target, index) => {
      if (target.price && !target.amount) {
        errors.push(`Take Profit ${index + 1}: Amount is required when price is set`);
      }
      if (target.amount && !target.price) {
        errors.push(`Take Profit ${index + 1}: Price is required when amount is set`);
      }
      if (target.price && target.amount) {
        const targetPrice = parseFloat(target.price);
        const targetAmount = parseFloat(target.amount);

        if (isNaN(targetPrice) || targetPrice <= 0) {
          errors.push(`Take Profit ${index + 1}: Price must be a valid positive number`);
        }
        if (isNaN(targetAmount) || targetAmount <= 0) {
          errors.push(`Take Profit ${index + 1}: Amount must be a valid positive number`);
        }

        // Only count executed (non-pending) TPs for validation
        // Pending TPs are just planned and don't count against the quantity
        if (!target.isPending) {
          totalExecutedTPQuantity += targetAmount;
        }
      }
    });

    // For free users, only check TP quantities if they have more than 1 target
    // Free users can customize amounts for their 1 allowed target
    if (userPlan?.limits.canUseAdvancedFeatures || targets.length > 1) {
      if (totalExecutedTPQuantity > totalQuantity) {
        errors.push(`Total executed Take Profit quantity (${totalExecutedTPQuantity}) cannot exceed trade quantity (${totalQuantity})`);
      }
    }

    // Validate manual closes (manual closes are always executed, never pending)
    let totalManualCloseQuantity = 0;

    manualCloses.forEach((close, index) => {
      // Manual close MUST have datetime since it's an executed action
      if (close.price || close.amount) {
        if (!close.datetime) {
          errors.push(`Manual Close ${index + 1}: Date/time is required`);
        }
      }

      if (close.price && !close.amount) {
        errors.push(`Manual Close ${index + 1}: Amount is required when price is set`);
      }
      if (close.amount && !close.price) {
        errors.push(`Manual Close ${index + 1}: Price is required when amount is set`);
      }
      if (close.price && close.amount) {
        const closePrice = parseFloat(close.price);
        const closeAmount = parseFloat(close.amount);

        if (isNaN(closePrice) || closePrice <= 0) {
          errors.push(`Manual Close ${index + 1}: Price must be a valid positive number`);
        }
        if (isNaN(closeAmount) || closeAmount <= 0) {
          errors.push(`Manual Close ${index + 1}: Amount must be a valid positive number`);
        }

        // Manual closes are always executed (not pending)
        totalManualCloseQuantity += closeAmount;
      }
    });

    // For free users, only check manual close quantities if they have more than 1 manual close
    // Free users can customize amounts for their 1 allowed manual close
    if (userPlan?.limits.canUseAdvancedFeatures || manualCloses.length > 1) {
      if (totalExecutedTPQuantity + totalManualCloseQuantity > totalQuantity) {
        errors.push(`Total closed quantity (${totalExecutedTPQuantity + totalManualCloseQuantity}) cannot exceed trade quantity (${totalQuantity})`);
      }
    }

    return errors;
  };

  // Handle form submission
  const handleSubmit = async () => {
    // Clear previous validation errors
    setValidationErrors([]);
    
    // Validate form
    const errors = validateForm();
    if (errors.length > 0) {
      setValidationErrors(errors);
      // Still show first error as toast for immediate feedback
      toast.error(errors[0]);
      return;
    }

    setIsSubmitting(true);

    try {
      // Use the direct values from the form
      const totalQuantity = parseFloat(quantity);

      // Prepare take profit levels from targets (only include complete entries)
      const takeProfits = targets
        .filter(target => target.price && target.amount && parseFloat(target.price) > 0 && parseFloat(target.amount) > 0)
        .map(target => ({
          price: parseFloat(target.price).toString(),
          quantity: parseFloat(target.amount).toString(),
          isHit: !target.isPending && !!target.datetime, // TP is hit only if user explicitly set it as not pending AND has datetime
          hitTime: (!target.isPending && target.datetime) ? target.datetime.toISOString() : undefined,
          actualPrice: (!target.isPending && target.datetime) ? parseFloat(target.price).toString() : undefined
        }));

      // Prepare manual closes data (only include entries that were actually executed - have datetime set)
      const manualClosesData = manualCloses
        .filter(close => close.price && close.amount && parseFloat(close.price) > 0 && parseFloat(close.amount) > 0 && close.datetime)
        .map(close => ({
          price: parseFloat(close.price).toString(),
          quantity: parseFloat(close.amount).toString(),
          fees: '0',
          executionTime: close.datetime!.toISOString(),
          reason: 'Manual close',
          notes: null
        }));


      // Prepare stop loss data with datetime information
      const stopLossData = stopLoss.price ? {
        price: stopLoss.price,
        isHit: !stopLoss.isPending && !!stopLoss.datetime,
        hitTime: !stopLoss.isPending && stopLoss.datetime ? stopLoss.datetime.toISOString() : null
      } : null;

      const tradeData = {
        portfolioId: activePortfolio!.id,
        symbol: symbol.trim().toUpperCase(),
        type: tradeType,
        quantity: totalQuantity.toString(),
        entryPrice: entryPrice,
        fee: fee || '0',
        stopLoss: stopLossData,
        takeProfits: takeProfits,
        manualCloses: manualClosesData,
        executionTime: executionTimeInput.utcDate.toISOString(),

        selectedPlaybookIds: selectedPlaybookIds,
        ruleCompletionData: convertRuleCompletionDataForAPI(selectedPlaybookIds, ruleCompletionData),
        psychology: userPlan?.limits?.canUsePsychologyTracking ? {
          emotionBefore: emotionBefore || null,
          emotionAfter: emotionAfter || null,
          confidenceLevel: parseInt(confidenceLevel),
          wasPlanned: wasPlanned === 'true',
          followedRules: followedRules === 'true',
          marketCondition: marketCondition || null
        } : undefined,
        journal: {
          journalEntry: journalEntry.trim() || null,
          quickNotes: quickNotes.trim() || null,
          lessonsLearned: lessonsLearned.trim() || null,
          whatWentWell: whatWentWell.trim() || null,
          whatToImprove: whatToImprove.trim() || null
        }
      };

      const formData = new FormData();
      formData.append('payload', JSON.stringify(tradeData));

      // Only include images if user can upload them
      if (canUploadImages && uploadedImages.length > 0) {
        uploadedImages.forEach((file) => {
          formData.append('screenshots', file);
        });
      } else if (uploadedImages.length > 0) {
        // Clear uploaded images if user can't upload them
        setUploadedImages([]);
      }

      const response = await fetch('/api/trades', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create trade');
      }

      toast.success(t('messages.createSuccess'));

      // Trigger real-time dashboard update
      triggerRefresh();

      // Reset form
      setSymbol('');
      setTradeType('BUY');
      setFee('');
      setEntryPrice('');
      setQuantity('');
      executionTimeInput.setFromUtc(new Date());
      setStopLoss({ price: '', datetime: new Date(), isPending: true });
      setTargets([{ id: '1', price: '', amount: '', datetime: new Date(), isPending: true }]);
      setManualCloses([]);
  
      setSelectedPlaybookIds([]);
      setRuleCompletionData([]);
      setEmotionBefore('');
      setEmotionAfter('');
      setConfidenceLevel('5');
      setWasPlanned('true');
      setFollowedRules('true');
      setMarketCondition('');
      setUploadedImages([]);

      onSuccess?.();
      onOpenChange(false);
      
    } catch (error) {
      console.error('Error creating trade:', error);
      toast.error(error instanceof Error ? error.message : t('messages.createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[95vh] w-full overflow-y-auto sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
        </DialogHeader>

        {/* Validation Errors Alert */}
        {validationErrors.length > 0 && (
          <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium text-red-800 dark:text-red-200">
                  {t('errors.fixErrors')}
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm text-red-700 dark:text-red-300">
                  {validationErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Active Portfolio Display */}
        {activePortfolio ? (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  {t('portfolio.addingTradeTo')}: {activePortfolio.name}
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-300">
                  {formatCurrency(activePortfolio.balance, activePortfolio.currency)} • {activePortfolio.accountType}
                </p>
              </div>
              <div className="text-blue-600 dark:text-blue-400">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <p className="text-sm font-medium text-red-900 dark:text-red-100">
              {t('portfolio.noActiveSelected')}
            </p>
          </div>
        )}

        <div className="space-y-6">
          {/* Section Navigation */}
          <div className="flex space-x-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
            {[
              { id: 'basic', label: t('sections.basicInfo') },
              { id: 'order', label: 'Order' },
              { id: 'playbook', label: t('sections.playbookRules') },
              { id: 'psychology', label: t('sections.psychology') },
              { id: 'journal', label: t('sections.journal') },
            ].map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  'flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all',
                  activeSection === section.id
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                )}
              >
                {section.label}
              </button>
            ))}
          </div>

          {/* Basic Info Section */}
          {activeSection === 'basic' && (
            <div className="space-y-4">
              {/* Symbol Selector */}
              <SymbolSelector
                value={symbol}
                onChange={(newSymbol, newSymbolData) => {
                  setSymbol(newSymbol);
                  setSymbolData(newSymbolData);
                }}
              />

              {/* Trade Type Selector */}
              <TradeTypeSelector
                value={tradeType}
                onChange={setTradeType}
              />

              {/* Contract Size Display */}
              {symbolData && (
                <div className="bg-neutral-50 dark:bg-neutral-800 p-3 rounded-lg">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-neutral-600 dark:text-neutral-400">{t('symbol.contractSize')}:</span>
                      <p className="font-medium">{symbolData.contractSize.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-neutral-600 dark:text-neutral-400">{t('symbol.lotRange')}:</span>
                      <p className="font-medium">{symbolData.minLot} - {symbolData.maxLot}</p>
                    </div>
                    <div>
                      <span className="text-neutral-600 dark:text-neutral-400">{t('symbol.pipSize')}:</span>
                      <p className="font-medium">{symbolData.pipSize}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Fee Field */}
              <div className="space-y-2">
                <Label>{t('basic.fee')}</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Optional trading fees or commissions for this trade
                </p>
              </div>
            </div>
          )}


          {/* Order Section */}
          {activeSection === 'order' && (
            <div className="space-y-6">
              {/* Entry Price and Quantity */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {/* Entry Price */}
                  <div className="space-y-2">
                    <Label>{t('basic.entryPrice')}</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                      <Input
                        type="number"
                        step="0.00001"
                        placeholder={t('basic.entryPricePlaceholder')}
                        value={entryPrice}
                        onChange={(e) => setEntryPrice(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="space-y-2">
                    <Label>{t('basic.quantity')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={t('basic.quantityPlaceholder')}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                    />
                  </div>
                </div>

                {/* Execution Time */}
                <div className="space-y-2">
                  <Label>{t('basic.executionTime')}</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !executionTimeInput.displayDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {executionTimeInput.displayDate ? formatters.formatDetailDate(executionTimeInput.utcDate) : <span>Pick a date and time</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarComponent
                        mode="single"
                        selected={executionTimeInput.displayDate}
                        onSelect={(date) => {
                          if (date) {
                            executionTimeInput.setDate(date);
                          }
                        }}
                        initialFocus
                      />
                      <div className="border-t pt-3 mt-3">
                        <div className="px-3 pb-3">
                          <Label className="text-sm font-medium">Time</Label>
                          <Input
                            type="time"
                            value={executionTimeInput.timeValue}
                            onChange={(e) => {
                              const [hours, minutes] = e.target.value.split(':').map(Number);
                              executionTimeInput.setTime(hours, minutes);
                            }}
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {/* Stop Loss */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold">{t('basic.stopLoss')}</h3>
                  <div className="flex-1 h-px bg-neutral-200 dark:bg-neutral-700"></div>
                </div>
                <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>{t('entries.price')}</Label>
                      <Input
                        type="number"
                        step="0.00001"
                        placeholder="1.2000"
                        value={stopLoss.price}
                        onChange={(e) => setStopLoss({...stopLoss, price: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('basic.stopLossDateTime')}</Label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        {!stopLoss.isPending && (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className={cn(
                                  "flex-1 justify-start text-left font-normal",
                                  !stopLoss.datetime && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {stopLoss.datetime ? formatters.formatDetailDate(stopLoss.datetime) : <span>{t('dateTime.selectDateTime')}</span>}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <div className="p-3">
                                <CalendarComponent
                                  mode="single"
                                  selected={stopLoss.datetime || undefined}
                                  onSelect={(date) => {
                                    if (date) {
                                      const currentDateTime = stopLoss.datetime || new Date();
                                      const newDateTime = new Date(date);
                                      newDateTime.setHours(currentDateTime.getHours());
                                      newDateTime.setMinutes(currentDateTime.getMinutes());
                                      setStopLoss({ ...stopLoss, datetime: newDateTime });
                                    }
                                  }}
                                  initialFocus
                                />
                                <div className="border-t pt-3 mt-3">
                                  <Label className="text-sm font-medium">{t('dateTime.time')}</Label>
                                  <div className="flex gap-2 mt-2">
                                    <Input
                                      type="time"
                                      value={stopLoss.datetime ? stopLoss.datetime.toTimeString().substring(0, 5) : "09:00"}
                                      onChange={(e) => {
                                        const [hours, minutes] = e.target.value.split(':').map(Number);
                                        const newDateTime = new Date(stopLoss.datetime || new Date());
                                        newDateTime.setHours(hours);
                                        newDateTime.setMinutes(minutes);
                                        setStopLoss({ ...stopLoss, datetime: newDateTime });
                                      }}
                                      className="flex-1"
                                    />
                                  </div>
                                </div>
                              </div>
                            </PopoverContent>
                          </Popover>
                        )}
                        <Button
                          variant={stopLoss.isPending ? "default" : "outline"}
                          size="sm"
                          onClick={() => setStopLoss({ ...stopLoss, isPending: !stopLoss.isPending })}
                          className="flex-shrink-0 whitespace-nowrap"
                        >
                          <Clock className="h-4 w-4 mr-2" />
                          {stopLoss.isPending ? t('entries.pending') : t('dateTime.setPending')}
                        </Button>
                      </div>
                      {stopLoss.isPending && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('entries.pending')}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Take Profit Targets */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold">{t('targets.title')}</h3>
                  <div className="flex-1 h-px bg-neutral-200 dark:bg-neutral-700"></div>
                  <Button
                    onClick={() => {
                      if (targets.length >= 1 && !userPlan?.limits.canUseAdvancedFeatures) {
                        setShowUpgradeModal(true);
                      } else {
                        addTarget();
                      }
                    }}
                    size="sm"
                    disabled={planLoading || targets.length >= 2}
                    title={planLoading ? "Loading plan information..." : targets.length >= 2 ? "Maximum 2 Take Profit targets" : undefined}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('targets.addTarget')}
                  </Button>
                </div>

  
                {/* Quantity Allocation Summary */}
                {/* {quantity && parseFloat(quantity) > 0 && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">Quantity Allocation</h4>
                    <div className="space-y-1 text-xs text-blue-700 dark:text-blue-300">
                      <div className="flex justify-between">
                        <span>Total Trade Quantity:</span>
                        <span className="font-medium">{parseFloat(quantity).toFixed(2)}</span>
                      </div>
                      {(() => {
                        const totalQuantity = parseFloat(quantity) || 0;
                        let pendingTPQty = 0;
                        let executedTPQty = 0;
                        let manualCloseQty = 0;
                        
                        targets.forEach(t => {
                          if (t.price && t.amount) {
                            const amt = parseFloat(t.amount) || 0;
                            if (t.isPending) {
                              pendingTPQty += amt;
                            } else {
                              executedTPQty += amt;
                            }
                          }
                        });
                        
                        // Manual closes are always executed (never pending)
                        manualCloses.forEach(c => {
                          if (c.price && c.amount) {
                            const amt = parseFloat(c.amount) || 0;
                            manualCloseQty += amt;
                          }
                        });
                        
                        // Only executed amounts count against the quantity
                        const totalExecuted = executedTPQty + manualCloseQty;
                        const remaining = totalQuantity - totalExecuted;
                        
                        return (
                          <>
                            {(pendingTPQty > 0 || executedTPQty > 0) && (
                              <>
                                <div className="border-t border-blue-200 dark:border-blue-700 my-1" />
                                {pendingTPQty > 0 && (
                                  <div className="flex justify-between">
                                    <span>Take Profit (Pending):</span>
                                    <span className="text-amber-600 dark:text-amber-400">{pendingTPQty.toFixed(2)} <span className="text-[10px]">(not counted)</span></span>
                                  </div>
                                )}
                                {executedTPQty > 0 && (
                                  <div className="flex justify-between">
                                    <span>Take Profit (Executed):</span>
                                    <span className="text-green-600 dark:text-green-400">{executedTPQty.toFixed(2)}</span>
                                  </div>
                                )}
                              </>
                            )}
                            {manualCloseQty > 0 && (
                              <>
                                {(pendingTPQty === 0 && executedTPQty === 0) && <div className="border-t border-blue-200 dark:border-blue-700 my-1" />}
                                <div className="flex justify-between">
                                  <span>Manual Close (Executed):</span>
                                  <span className="text-green-600 dark:text-green-400">{manualCloseQty.toFixed(2)}</span>
                                </div>
                              </>
                            )}
                            <div className="border-t border-blue-200 dark:border-blue-700 my-1" />
                            <div className="flex justify-between font-medium">
                              <span>Remaining:</span>
                              <span className={remaining < 0 ? "text-red-600 dark:text-red-400" : ""}>
                                {remaining.toFixed(2)}
                              </span>
                            </div>
                            {remaining < 0 && (
                              <div className="mt-2 text-red-600 dark:text-red-400">
                                ⚠️ Over-allocated by {Math.abs(remaining).toFixed(2)}
                              </div>
                            )}
                            {pendingTPQty > 0 && (
                              <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-900/20 rounded text-[11px] text-amber-700 dark:text-amber-300">
                                ℹ️ Pending TPs are planned targets that don&apos;t count against current quantity
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )} */}

                {targets.length > 0 && targets.map((target, index) => (
                  <div key={target.id} className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">TP {index + 1}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTarget(target.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label>{t('entries.price')}</Label>
                        <Input
                          type="number"
                          step="0.00001"
                          placeholder="1.2700"
                          value={target.price}
                          onChange={(e) => updateTarget(target.id, 'price', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t('entries.amount')}</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="1"
                          value={target.amount}
                          onChange={(e) => updateTarget(target.id, 'amount', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t('targets.dateTime')}</Label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          {!target.isPending && (
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className={cn(
                                    "flex-1 justify-start text-left font-normal",
                                    !target.datetime && "text-muted-foreground"
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {target.datetime ? formatters.formatDetailDate(target.datetime) : <span>{t('dateTime.selectDateTime')}</span>}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                <div className="p-3">
                                  <CalendarComponent
                                    mode="single"
                                    selected={target.datetime || undefined}
                                    onSelect={(date) => {
                                      if (date) {
                                        const currentDateTime = target.datetime || new Date();
                                        const newDateTime = new Date(date);
                                        newDateTime.setHours(currentDateTime.getHours());
                                        newDateTime.setMinutes(currentDateTime.getMinutes());
                                        updateTarget(target.id, 'datetime', newDateTime);
                                      }
                                    }}
                                    initialFocus
                                  />
                                  <div className="border-t pt-3 mt-3">
                                    <Label className="text-sm font-medium">{t('dateTime.time')}</Label>
                                    <div className="flex gap-2 mt-2">
                                      <Input
                                        type="time"
                                        value={target.datetime ? target.datetime.toTimeString().substring(0, 5) : "09:00"}
                                        onChange={(e) => {
                                          const [hours, minutes] = e.target.value.split(':').map(Number);
                                          const newDateTime = new Date(target.datetime || new Date());
                                          newDateTime.setHours(hours);
                                          newDateTime.setMinutes(minutes);
                                          updateTarget(target.id, 'datetime', newDateTime);
                                        }}
                                        className="flex-1"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          )}
                          <Button
                            variant={target.isPending ? "default" : "outline"}
                            size="sm"
                            onClick={() => updateTarget(target.id, 'isPending', !target.isPending)}
                            className="flex-shrink-0 whitespace-nowrap"
                          >
                            <Clock className="h-4 w-4 mr-2" />
                            {target.isPending ? t('entries.pending') : t('dateTime.setPending')}
                          </Button>
                        </div>
                        {target.isPending && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('entries.pending')}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Manual Close */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold">{t('manualClose.title')}</h3>
                  <div className="flex-1 h-px bg-neutral-200 dark:bg-neutral-700"></div>
                  <Button
                    onClick={() => {
                      if (manualCloses.length >= 1 && !userPlan?.limits.canUseAdvancedFeatures) {
                        setShowUpgradeModal(true);
                      } else {
                        addManualClose();
                      }
                    }}
                    size="sm"
                    disabled={planLoading || manualCloses.length >= 2}
                    title={planLoading ? "Loading plan information..." : manualCloses.length >= 2 ? "Maximum 2 Manual Closes per trade" : undefined}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Manual Close
                  </Button>
                </div>

  
                {manualCloses.length > 0 && manualCloses.map((manualClose, index) => (
                  <div key={manualClose.id} className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Manual Close {index + 1}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeManualClose(manualClose.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label>{t('entries.price')}</Label>
                        <Input
                          type="number"
                          step="0.00001"
                          placeholder="1.2500"
                          value={manualClose.price}
                          onChange={(e) => updateManualClose(manualClose.id, 'price', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t('entries.amount')}</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="1000"
                          value={manualClose.amount}
                          onChange={(e) => updateManualClose(manualClose.id, 'amount', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t('manualClose.dateTime')} <span className="text-red-500">*</span></Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !manualClose.datetime && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {manualClose.datetime ? formatters.formatDetailDate(manualClose.datetime) : <span>{t('dateTime.selectDateTime')}</span>}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <div className="p-3">
                              <CalendarComponent
                                mode="single"
                                selected={manualClose.datetime || undefined}
                                onSelect={(date) => {
                                  if (date) {
                                    const currentDateTime = manualClose.datetime || new Date();
                                    const newDateTime = new Date(date);
                                    newDateTime.setHours(currentDateTime.getHours());
                                    newDateTime.setMinutes(currentDateTime.getMinutes());
                                    updateManualClose(manualClose.id, 'datetime', newDateTime);
                                  }
                                }}
                                initialFocus
                              />
                              <div className="border-t pt-3 mt-3">
                                <Label className="text-sm font-medium">{t('dateTime.time')}</Label>
                                <div className="flex gap-2 mt-2">
                                  <Input
                                    type="time"
                                    value={manualClose.datetime ? manualClose.datetime.toTimeString().substring(0, 5) : "09:00"}
                                    onChange={(e) => {
                                      const [hours, minutes] = e.target.value.split(':').map(Number);
                                      const newDateTime = new Date(manualClose.datetime || new Date());
                                      newDateTime.setHours(hours);
                                      newDateTime.setMinutes(minutes);
                                      updateManualClose(manualClose.id, 'datetime', newDateTime);
                                    }}
                                    className="flex-1"
                                  />
                                </div>
                              </div>
                            </div>
                          </PopoverContent>
                        </Popover>
                        <p className="text-xs text-muted-foreground">
                          {t('manualClose.dateTimeDescription')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Playbook Rules Section */}
          {activeSection === 'playbook' && (
            <div className="space-y-6">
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
          )}

          {/* Psychology Section */}
          {activeSection === 'psychology' && (
            <div className="space-y-6">
              {/* Emotional Tracking - New Component */}
              <EmotionTracker
                emotionBefore={emotionBefore}
                onEmotionBeforeChange={setEmotionBefore}
                emotionAfter={emotionAfter}
                onEmotionAfterChange={setEmotionAfter}
                confidenceLevel={confidenceLevel}
                onConfidenceLevelChange={setConfidenceLevel}
                wasPlanned={wasPlanned}
                onWasPlannedChange={setWasPlanned}
                followedRules={followedRules}
                onFollowedRulesChange={setFollowedRules}
                marketCondition={marketCondition}
                onMarketConditionChange={setMarketCondition}
              />
            </div>
          )}

          {/* Journal Section */}
          {activeSection === 'journal' && (
            <div className="space-y-6">

              {/* Journal Entry */}
              <div className="space-y-3">
                <Label htmlFor="journalEntry" className="text-sm font-medium">
                  {t('journal.journalEntry')}
                </Label>
                <Textarea
                  id="journalEntry"
                  placeholder={t('journal.journalEntryPlaceholder') || 'Write a detailed journal entry about this trade...'}
                  value={journalEntry}
                  onChange={(e) => setJournalEntry(e.target.value)}
                  rows={4}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  {t('journal.journalEntryDescription')}
                </p>
              </div>

              {/* Quick Notes */}
              <div className="space-y-3">
                <Label htmlFor="quickNotes" className="text-sm font-medium">
                  {t('journal.quickNotes')}
                </Label>
                <Textarea
                  id="quickNotes"
                  placeholder={t('journal.quickNotesPlaceholder') || 'Quick observations or reminders...'}
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  rows={2}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  {t('journal.quickNotesDescription')}
                </p>
              </div>

              {/* Lessons Learned */}
              <div className="space-y-3">
                <Label htmlFor="lessonsLearned" className="text-sm font-medium">
                  {t('journal.lessonsLearned')}
                </Label>
                <Textarea
                  id="lessonsLearned"
                  placeholder={t('journal.lessonsLearnedPlaceholder') || 'What did you learn from this trade?'}
                  value={lessonsLearned}
                  onChange={(e) => setLessonsLearned(e.target.value)}
                  rows={3}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  {t('journal.lessonsLearnedDescription')}
                </p>
              </div>

              {/* What Went Well */}
              <div className="space-y-3">
                <Label htmlFor="whatWentWell" className="text-sm font-medium">
                  {t('journal.whatWentWell')}
                </Label>
                <Textarea
                  id="whatWentWell"
                  placeholder={t('journal.whatWentWellPlaceholder') || 'What aspects of this trade were successful?'}
                  value={whatWentWell}
                  onChange={(e) => setWhatWentWell(e.target.value)}
                  rows={3}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  {t('journal.whatWentWellDescription')}
                </p>
              </div>

              {/* What To Improve */}
              <div className="space-y-3">
                <Label htmlFor="whatToImprove" className="text-sm font-medium">
                  {t('journal.whatToImprove')}
                </Label>
                <Textarea
                  id="whatToImprove"
                  placeholder={t('journal.whatToImprovePlaceholder') || 'What could be improved for future trades?'}
                  value={whatToImprove}
                  onChange={(e) => setWhatToImprove(e.target.value)}
                  rows={3}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  {t('journal.whatToImproveDescription')}
                </p>
              </div>

              {/* Image Upload */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">{t('journal.screenshotsCharts')}</Label>
                  {!canUploadImages && !planLoading && (
                    <div className="flex items-center gap-1">
                      <Crown className="h-4 w-4 text-amber-600" />
                      <span className="text-xs text-amber-600 font-medium">STARTER+</span>
                    </div>
                  )}
                </div>
                <div
                  className={cn(
                    "border-2 border-dashed rounded-lg p-6 transition-colors",
                    canUploadImages
                      ? "border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600 cursor-pointer"
                      : "border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 cursor-not-allowed"
                  )}
                  onClick={() => {
                    if (!canUploadImages && !planLoading) {
                      setShowUpgradeModal(true);
                    }
                  }}
                >
                  <div className="text-center">
                    <Upload className={cn(
                      "mx-auto h-8 w-8 mb-3",
                      canUploadImages ? "text-neutral-400" : "text-neutral-300 dark:text-neutral-600"
                    )} />
                    <div>
                      <label
                        htmlFor="file-upload"
                        className={cn(
                          "cursor-pointer",
                          !canUploadImages && !planLoading && "cursor-not-allowed"
                        )}
                      >
                        <span className={cn(
                          "text-sm font-medium",
                          canUploadImages
                            ? "text-neutral-900 dark:text-white hover:text-neutral-700 dark:hover:text-neutral-300"
                            : "text-neutral-500 dark:text-neutral-400"
                        )}>
                          {t('journal.clickToUpload')}
                        </span>
                        <p className={cn(
                          "text-xs mt-1",
                          canUploadImages
                            ? "text-muted-foreground"
                            : "text-neutral-400 dark:text-neutral-500"
                        )}>
                          {t('journal.uploadFormat')}
                        </p>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          multiple
                          accept="image/*"
                          className="sr-only"
                          onChange={handleImageUpload}
                          disabled={!canUploadImages && !planLoading}
                        />
                      </label>
                    </div>
                  </div>
                </div>
                {uploadedImages.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {uploadedImages.map((file, index) => (
                      <div key={index} className="relative group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Upload ${index + 1}`}
                          className="w-full h-20 object-cover rounded-lg border border-neutral-200 dark:border-neutral-700"
                        />
                        <button
                          onClick={() => removeImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-lg transition-colors" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t border-neutral-200 dark:border-neutral-700">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={isSubmitting || !activePortfolio}
            >
              {isSubmitting ? 'Creating...' : 'Create Trade'}
            </Button>
          </div>
        </div>

      </DialogContent>
    </Dialog>

    {/* Upgrade Modal */}
    <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-600" />
            Upgrade Required
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            This feature requires a <span className="font-semibold">STARTER</span> or <span className="font-semibold">PRO</span> plan.
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowUpgradeModal(false)}
              className="flex-1"
            >
              Maybe Later
            </Button>
            <Button
              onClick={() => {
                // Navigate to upgrade page
                window.location.href = '/dashboard/upgrade';
              }}
              className="flex-1"
            >
              Upgrade Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* Upgrade Modal */}
    <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-600" />
            Upgrade Required
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            This feature requires a <span className="font-semibold">STARTER</span> or <span className="font-semibold">PRO</span> plan.
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowUpgradeModal(false)}
              className="flex-1"
            >
              Maybe Later
            </Button>
            <Button
              onClick={() => {
                // Navigate to upgrade page
                window.location.href = '/dashboard/upgrade';
              }}
              className="flex-1"
            >
              Upgrade Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
