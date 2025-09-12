'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { CalendarIcon, Plus, Trash2, Upload, Clock, DollarSign } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '@/components/ui/command';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { useActivePortfolio } from '@/store/portfolio-store';
import { toast } from 'sonner';

interface AddTradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface Entry {
  id: string;
  price: string;
  amount: string;
  datetime: Date | null;
  isPending: boolean;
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

// Popular trading symbols
const POPULAR_SYMBOLS = [
  'EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD',
  'AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'NVDA', 'META',
  'BTCUSDT', 'ETHUSDT', 'ADAUSDT', 'DOTUSDT', 'LINKUSDT', 'XRPUSDT'
];

// Emotional states for tracking
const EMOTIONAL_STATES = [
  'Confident', 'Anxious', 'Excited', 'Fearful', 'Greedy', 'Patient', 'Impulsive', 'Calm', 'Stressed', 'Focused'
];

export function AddTradeModal({ open, onOpenChange, onSuccess }: AddTradeModalProps) {
  const t = useTranslations('trades.modal');
  
  // Portfolio integration
  const activePortfolio = useActivePortfolio();
  
  // Loading state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  // Basic trade info
  const [symbol, setSymbol] = React.useState('');
  const [portfolio, setPortfolio] = React.useState('');
  const [tradeType, setTradeType] = React.useState('');
  const [fee, setFee] = React.useState('');

  // Multi-entry system
  const [entries, setEntries] = React.useState<Entry[]>([
    { id: '1', price: '', amount: '', datetime: new Date(), isPending: false }
  ]);

  // Stop loss
  const [stopLoss, setStopLoss] = React.useState<StopLoss>({
    price: '',
    datetime: new Date(),
    isPending: false
  });

  // Multi-target system
  const [targets, setTargets] = React.useState<Target[]>([
    { id: '1', price: '', amount: '', datetime: new Date(), isPending: false }
  ]);

  // Multi-manual close system
  const [manualCloses, setManualCloses] = React.useState<ManualClose[]>([
    { id: '1', price: '', amount: '', datetime: new Date(), isPending: false }
  ]);

  // Journal and emotional tracking
  const [uploadedImages, setUploadedImages] = React.useState<File[]>([]);
  const [journal, setJournal] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [strategy, setStrategy] = React.useState('');
  const [emotionBefore, setEmotionBefore] = React.useState('');
  const [emotionAfter, setEmotionAfter] = React.useState('');
  const [confidenceLevel, setConfidenceLevel] = React.useState('5');
  const [wasPlanned, setWasPlanned] = React.useState('true');
  const [followedRules, setFollowedRules] = React.useState('true');
  const [marketCondition, setMarketCondition] = React.useState('');

  // UI states
  const [symbolOpen, setSymbolOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState('basic');

  // Add new entry
  const addEntry = () => {
    const newEntry: Entry = {
      id: Date.now().toString(),
      price: '',
      amount: '',
      datetime: new Date(),
      isPending: false
    };
    setEntries([...entries, newEntry]);
  };

  // Remove entry
  const removeEntry = (id: string) => {
    if (entries.length > 1) {
      setEntries(entries.filter(entry => entry.id !== id));
    }
  };

  // Update entry
  const updateEntry = (id: string, field: keyof Entry, value: unknown) => {
    setEntries(entries.map(entry => 
      entry.id === id ? { ...entry, [field]: value } : entry
    ));
  };

  // Add new target
  const addTarget = () => {
    const newTarget: Target = {
      id: Date.now().toString(),
      price: '',
      amount: '',
      datetime: new Date(),
      isPending: false
    };
    setTargets([...targets, newTarget]);
  };

  // Remove target
  const removeTarget = (id: string) => {
    if (targets.length > 1) {
      setTargets(targets.filter(target => target.id !== id));
    }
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
      isPending: false
    };
    setManualCloses([...manualCloses, newManualClose]);
  };

  // Remove manual close
  const removeManualClose = (id: string) => {
    if (manualCloses.length > 1) {
      setManualCloses(manualCloses.filter(manualClose => manualClose.id !== id));
    }
  };

  // Update manual close
  const updateManualClose = (id: string, field: keyof ManualClose, value: unknown) => {
    setManualCloses(manualCloses.map(manualClose => 
      manualClose.id === id ? { ...manualClose, [field]: value } : manualClose
    ));
  };

  // Handle image upload
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setUploadedImages([...uploadedImages, ...files]);
  };

  // Remove uploaded image
  const removeImage = (index: number) => {
    setUploadedImages(uploadedImages.filter((_, i) => i !== index));
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!activePortfolio) {
      toast.error('No active portfolio selected');
      return;
    }

    // Validation
    if (!symbol.trim()) {
      toast.error('Symbol is required');
      return;
    }

    if (!tradeType) {
      toast.error('Trade type is required');
      return;
    }

    if (entries.length === 0 || !entries[0].price || !entries[0].amount) {
      toast.error('At least one entry with price and amount is required');
      return;
    }

    setIsSubmitting(true);

    try {
      // Calculate total quantity from entries
      const totalQuantity = entries.reduce((sum, entry) => {
        return sum + (parseFloat(entry.amount) || 0);
      }, 0);

      // Use the first entry as the main entry price (could be enhanced to calculate weighted average)
      const entryPrice = entries[0].price;
      const executionTime = entries[0].datetime || new Date();

      // Prepare take profit levels from targets
      const takeProfits = targets
        .filter(target => target.price && target.amount)
        .map(target => ({
          price: target.price,
          quantity: target.amount
        }));

      // Prepare manual closes data
      const manualClosesData = manualCloses
        .filter(close => close.price && close.amount)
        .map(close => ({
          price: close.price,
          quantity: close.amount,
          fees: '0', // Could be enhanced to allow fee input
          executionTime: close.datetime || new Date(),
          reason: 'Manual close',
          notes: null
        }));

      // Prepare tags (could be enhanced to allow custom tags)
      const tags = strategy ? [strategy] : [];

      const tradeData = {
        portfolioId: activePortfolio.id,
        symbol: symbol.trim().toUpperCase(),
        type: tradeType,
        quantity: totalQuantity.toString(),
        entryPrice: entryPrice,
        stopLoss: stopLoss.price || null,
        takeProfits: takeProfits,
        manualCloses: manualClosesData,
        executionTime: executionTime.toISOString(),
        notes: notes.trim() || null,
        tags: tags
      };

      const response = await fetch('/api/trades', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tradeData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create trade');
      }

      toast.success('Trade created successfully!');
      
      // Reset form
      setSymbol('');
      setPortfolio('');
      setTradeType('');
      setFee('');
      setEntries([{ id: '1', price: '', amount: '', datetime: new Date(), isPending: false }]);
      setStopLoss({ price: '', datetime: new Date(), isPending: false });
      setTargets([{ id: '1', price: '', amount: '', datetime: new Date(), isPending: false }]);
      setManualCloses([{ id: '1', price: '', amount: '', datetime: new Date(), isPending: false }]);
      setJournal('');
      setNotes('');
      setStrategy('');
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
      toast.error(error instanceof Error ? error.message : 'Failed to create trade');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[95vh] w-full overflow-y-auto sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
        </DialogHeader>

        {/* Active Portfolio Display */}
        {activePortfolio ? (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  Adding trade to: {activePortfolio.name}
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-300">
                  ${parseFloat(activePortfolio.balance).toLocaleString()} • {activePortfolio.accountType}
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
              No active portfolio selected. Please select a portfolio first.
            </p>
          </div>
        )}

        <div className="space-y-6">
          {/* Section Navigation */}
          <div className="flex space-x-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
            {[
              { id: 'basic', label: 'Basic Info' },
              { id: 'entries', label: 'Entries' },
              { id: 'targets', label: 'Targets & SL' },
              { id: 'psychology', label: 'Psychology' },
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
              <div className="grid grid-cols-2 gap-4">
                {/* Symbol Search */}
                <div className="space-y-2">
                  <Label>Symbol</Label>
                  <Popover open={symbolOpen} onOpenChange={setSymbolOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={symbolOpen}
                        className="w-full justify-between"
                      >
                        {symbol || "Search symbol..."}
                        <CalendarIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search symbols..." />
                        <CommandEmpty>No symbols found.</CommandEmpty>
                        <CommandGroup>
                          {POPULAR_SYMBOLS.map((sym) => (
                            <CommandItem
                              key={sym}
                              onSelect={() => {
                                setSymbol(sym);
                                setSymbolOpen(false);
                              }}
                            >
                              {sym}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Portfolio */}
                <div className="space-y-2">
                  <Label>Portfolio</Label>
                  <Select value={portfolio} onValueChange={setPortfolio}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select portfolio" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ftmo">FTMO Challenge</SelectItem>
                      <SelectItem value="personal">Personal Trading</SelectItem>
                      <SelectItem value="demo">Demo Account</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Trade Type */}
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={tradeType} onValueChange={setTradeType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BUY">Long (Buy)</SelectItem>
                      <SelectItem value="SELL">Short (Sell)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Fee */}
                <div className="space-y-2">
                  <Label>Fee (Optional)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Entries Section */}
          {activeSection === 'entries' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Trade Entries</h3>
                <Button onClick={addEntry} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Entry
                </Button>
              </div>

              {entries.map((entry, index) => (
                <div key={entry.id} className="p-4 border border-neutral-200 dark:border-neutral-700 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Entry {index + 1}</h4>
                    {entries.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeEntry(entry.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label>{t('entries.price')}</Label>
                      <Input
                        type="number"
                        step="0.00001"
                        placeholder="1.2345"
                        value={entry.price}
                        onChange={(e) => updateEntry(entry.id, 'price', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('entries.amount')}</Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="1000"
                        value={entry.amount}
                        onChange={(e) => updateEntry(entry.id, 'amount', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('entries.dateTime')}</Label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        {!entry.isPending && (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className={cn(
                                  "flex-1 justify-start text-left font-normal",
                                  !entry.datetime && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {entry.datetime ? format(entry.datetime, "MMM d, h:mm a") : <span>{t('dateTime.selectDateTime')}</span>}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <div className="p-3">
                                <CalendarComponent
                                  mode="single"
                                  selected={entry.datetime || undefined}
                                  onSelect={(date) => {
                                    if (date) {
                                      const currentDateTime = entry.datetime || new Date();
                                      const newDateTime = new Date(date);
                                      newDateTime.setHours(currentDateTime.getHours());
                                      newDateTime.setMinutes(currentDateTime.getMinutes());
                                      updateEntry(entry.id, 'datetime', newDateTime);
                                    }
                                  }}
                                  initialFocus
                                />
                                <div className="border-t pt-3 mt-3">
                                  <Label className="text-sm font-medium">{t('dateTime.time')}</Label>
                                  <div className="flex gap-2 mt-2">
                                    <Input
                                      type="time"
                                      value={entry.datetime ? format(entry.datetime, "HH:mm") : "09:00"}
                                      onChange={(e) => {
                                        const [hours, minutes] = e.target.value.split(':').map(Number);
                                        const newDateTime = new Date(entry.datetime || new Date());
                                        newDateTime.setHours(hours);
                                        newDateTime.setMinutes(minutes);
                                        updateEntry(entry.id, 'datetime', newDateTime);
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
                          variant={entry.isPending ? "default" : "outline"}
                          size="sm"
                          onClick={() => updateEntry(entry.id, 'isPending', !entry.isPending)}
                          className="flex-shrink-0 whitespace-nowrap"
                        >
                          <Clock className="h-4 w-4 mr-2" />
                          {entry.isPending ? t('entries.pending') : t('dateTime.setPending')}
                        </Button>
                      </div>
                      {entry.isPending && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('entries.pending')}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Targets & Stop Loss Section */}
          {activeSection === 'targets' && (
            <div className="space-y-6">
              {/* Stop Loss */}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold">{t('basic.stopLoss')}</h3>
                <div className="p-4 border border-red-200 dark:border-red-800 rounded-lg">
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
                                {stopLoss.datetime ? format(stopLoss.datetime, "MMM d, h:mm a") : <span>{t('dateTime.selectDateTime')}</span>}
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
                                      value={stopLoss.datetime ? format(stopLoss.datetime, "HH:mm") : "09:00"}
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
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{t('targets.title')}</h3>
                  <Button onClick={addTarget} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    {t('targets.addTarget')}
                  </Button>
                </div>

                {targets.map((target, index) => (
                  <div key={target.id} className="p-4 border border-green-200 dark:border-green-800 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">TP {index + 1}</h4>
                      {targets.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTarget(target.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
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
                          placeholder="500"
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
                                  {target.datetime ? format(target.datetime, "MMM d, h:mm a") : <span>{t('dateTime.selectDateTime')}</span>}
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
                                        value={target.datetime ? format(target.datetime, "HH:mm") : "09:00"}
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
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{t('manualClose.title')}</h3>
                  <Button onClick={addManualClose} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Manual Close
                  </Button>
                </div>

                {manualCloses.map((manualClose, index) => (
                  <div key={manualClose.id} className="p-4 border border-neutral-200 dark:border-neutral-700 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Manual Close {index + 1}</h4>
                      {manualCloses.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeManualClose(manualClose.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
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
                        <Label>{t('manualClose.dateTime')}</Label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          {!manualClose.isPending && (
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className={cn(
                                    "flex-1 justify-start text-left font-normal",
                                    !manualClose.datetime && "text-muted-foreground"
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {manualClose.datetime ? format(manualClose.datetime, "MMM d, h:mm a") : <span>{t('dateTime.selectDateTime')}</span>}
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
                                        value={manualClose.datetime ? format(manualClose.datetime, "HH:mm") : "09:00"}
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
                          )}
                          <Button
                            variant={manualClose.isPending ? "default" : "outline"}
                            size="sm"
                            onClick={() => updateManualClose(manualClose.id, 'isPending', !manualClose.isPending)}
                            className="flex-shrink-0 whitespace-nowrap"
                          >
                            <Clock className="h-4 w-4 mr-2" />
                            {manualClose.isPending ? t('entries.pending') : t('dateTime.setPending')}
                          </Button>
                        </div>
                        {manualClose.isPending && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('entries.pending')}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Psychology Section */}
          {activeSection === 'psychology' && (
            <div className="space-y-6">
              {/* Image Upload */}
              <div className="space-y-3">
                <Label>Upload Images</Label>
                <div className="border-2 border-dashed border-neutral-300 dark:border-neutral-700 rounded-lg p-6">
                  <div className="text-center">
                    <Upload className="mx-auto h-12 w-12 text-neutral-400" />
                    <div className="mt-4">
                      <label htmlFor="file-upload" className="cursor-pointer">
                        <span className="mt-2 block text-sm font-medium text-neutral-900 dark:text-white">
                          Click to upload screenshots
                        </span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          multiple
                          accept="image/*"
                          className="sr-only"
                          onChange={handleImageUpload}
                        />
                      </label>
                    </div>
                  </div>
                </div>
                {uploadedImages.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {uploadedImages.map((file, index) => (
                      <div key={index} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Upload ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <button
                          onClick={() => removeImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Journal & Notes */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Journal</Label>
                  <Textarea
                    placeholder="Detailed trade analysis..."
                    value={journal}
                    onChange={(e) => setJournal(e.target.value)}
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea
                    placeholder="Quick notes..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                  />
                </div>
              </div>

              {/* Strategy */}
              <div className="space-y-2">
                <Label>Strategy</Label>
                <Input
                  placeholder="e.g., Breakout, Scalping, Swing Trading"
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value)}
                />
              </div>

              {/* Emotional Tracking */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Emotional Tracking</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Emotion Before Trade</Label>
                    <Select value={emotionBefore} onValueChange={setEmotionBefore}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select emotion" />
                      </SelectTrigger>
                      <SelectContent>
                        {EMOTIONAL_STATES.map((emotion) => (
                          <SelectItem key={emotion} value={emotion.toLowerCase()}>
                            {emotion}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Emotion After Trade</Label>
                    <Select value={emotionAfter} onValueChange={setEmotionAfter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select emotion" />
                      </SelectTrigger>
                      <SelectContent>
                        {EMOTIONAL_STATES.map((emotion) => (
                          <SelectItem key={emotion} value={emotion.toLowerCase()}>
                            {emotion}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Confidence Level (1-10)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={confidenceLevel}
                    onChange={(e) => setConfidenceLevel(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Was Planned?</Label>
                    <Select value={wasPlanned} onValueChange={setWasPlanned}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Yes</SelectItem>
                        <SelectItem value="false">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Followed Rules?</Label>
                    <Select value={followedRules} onValueChange={setFollowedRules}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Yes</SelectItem>
                        <SelectItem value="false">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Market Condition</Label>
                  <Select value={marketCondition} onValueChange={setMarketCondition}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select condition" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="trending">Trending</SelectItem>
                      <SelectItem value="ranging">Ranging</SelectItem>
                      <SelectItem value="volatile">Volatile</SelectItem>
                      <SelectItem value="calm">Calm</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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
  );
}