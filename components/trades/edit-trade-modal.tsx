'use client';

import * as React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmotionTracker } from './emotion-tracker';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

interface TradeData {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  initialQuantity: string;
  averageEntryPrice: string;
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
}

interface EditTradeModalProps {
  tradeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function EditTradeModal({ tradeId, open, onOpenChange, onSuccess }: EditTradeModalProps) {
  const t = useTranslations();
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('basic');
  const [trade, setTrade] = React.useState<TradeData | null>(null);
  const [emotionBefore, setEmotionBefore] = React.useState('');
  const [emotionAfter, setEmotionAfter] = React.useState('');
  const [confidenceLevel, setConfidenceLevel] = React.useState('5');
  const [wasPlanned, setWasPlanned] = React.useState('');
  const [followedRules, setFollowedRules] = React.useState('');
  const [marketCondition, setMarketCondition] = React.useState('');
  
  // Journal state
  const [journalEntry, setJournalEntry] = React.useState('');
  const [quickNotes, setQuickNotes] = React.useState('');
  const [lessonsLearned, setLessonsLearned] = React.useState('');
  const [whatWentWell, setWhatWentWell] = React.useState('');
  const [whatToImprove, setWhatToImprove] = React.useState('');

  // Load trade data
  React.useEffect(() => {
    if (open && tradeId) {
      loadTradeData();
    }
  }, [open, tradeId]);

  const loadTradeData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/trades/${tradeId}`);
      if (!response.ok) {
        throw new Error('Failed to load trade data');
      }
      const tradeData = await response.json();
      setTrade(tradeData);
      
      // Populate form fields
      setEmotionBefore(tradeData.psychology?.emotionBefore || '');
      setEmotionAfter(tradeData.psychology?.emotionAfter || '');
      setConfidenceLevel(tradeData.psychology?.confidenceLevel?.toString() || '5');
      setWasPlanned(tradeData.psychology?.wasPlanned ? 'true' : 'false');
      setFollowedRules(tradeData.psychology?.followedRules ? 'true' : 'false');
      setMarketCondition(tradeData.psychology?.marketCondition || '');
      
      // Populate journal fields
      setJournalEntry(tradeData.journal?.journalEntry || '');
      setQuickNotes(tradeData.journal?.quickNotes || '');
      setLessonsLearned(tradeData.journal?.lessonsLearned || '');
      setWhatWentWell(tradeData.journal?.whatWentWell || '');
      setWhatToImprove(tradeData.journal?.whatToImprove || '');
    } catch (error) {
      console.error('Error loading trade:', error);
      toast.error('Failed to load trade data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      
      const updateData = {
        psychology: {
          emotionBefore: emotionBefore || null,
          emotionAfter: emotionAfter || null,
          confidenceLevel: parseInt(confidenceLevel),
          wasPlanned: wasPlanned === 'true',
          followedRules: followedRules === 'true',
          marketCondition: marketCondition || null
        },
        journal: {
          journalEntry: journalEntry.trim() || null,
          quickNotes: quickNotes.trim() || null,
          lessonsLearned: lessonsLearned.trim() || null,
          whatWentWell: whatWentWell.trim() || null,
          whatToImprove: whatToImprove.trim() || null
        }
      };

      const response = await fetch(`/api/trades/${tradeId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error('Failed to update trade');
      }

      toast.success('Trade updated successfully');
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating trade:', error);
      toast.error('Failed to update trade');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Edit Trade</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading trade data...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!trade) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Edit Trade</DialogTitle>
          </DialogHeader>
          <Alert>
            <AlertDescription>
              Failed to load trade data. Please try again.
            </AlertDescription>
          </Alert>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Trade - {trade.symbol}</DialogTitle>
        </DialogHeader>

        {/* Trade Summary */}
        <div className="bg-muted/50 p-4 rounded-lg">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Symbol:</span>
              <p className="font-medium">{trade.symbol}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Type:</span>
              <p className="font-medium">{trade.type}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Quantity:</span>
              <p className="font-medium">{trade.initialQuantity}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Entry Price:</span>
              <p className="font-medium">${trade.averageEntryPrice}</p>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic">{t('trades.modal.sections.basicInfo')}</TabsTrigger>
            <TabsTrigger value="psychology">{t('sections.psychology')}</TabsTrigger>
            <TabsTrigger value="journal">{t('sections.journal')}</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="text-sm text-muted-foreground">
               {t('trades.modal.sections.basicInfoDescription')}
             </div>
          </TabsContent>

          <TabsContent value="psychology" className="space-y-4">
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
          </TabsContent>

          <TabsContent value="journal" className="space-y-6">
            {/* Journal Entry */}
            <div className="space-y-3">
              <Label htmlFor="journalEntry">Journal Entry</Label>
              <Textarea
                id="journalEntry"
                placeholder="Write a detailed journal entry about this trade..."
                value={journalEntry}
                onChange={(e) => setJournalEntry(e.target.value)}
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                Detailed analysis and thoughts about this trade
              </p>
            </div>

            {/* Quick Notes */}
            <div className="space-y-3">
              <Label htmlFor="quickNotes">Quick Notes</Label>
              <Textarea
                id="quickNotes"
                placeholder="Quick observations or reminders..."
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                rows={2}
              />
              <p className="text-xs text-muted-foreground">
                Brief notes and key observations
              </p>
            </div>

            {/* Lessons Learned */}
            <div className="space-y-3">
              <Label htmlFor="lessonsLearned">Lessons Learned</Label>
              <Textarea
                id="lessonsLearned"
                placeholder="What did you learn from this trade?"
                value={lessonsLearned}
                onChange={(e) => setLessonsLearned(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Key takeaways and insights gained
              </p>
            </div>

            {/* What Went Well */}
            <div className="space-y-3">
              <Label htmlFor="whatWentWell">What Went Well</Label>
              <Textarea
                id="whatWentWell"
                placeholder="What aspects of this trade were successful?"
                value={whatWentWell}
                onChange={(e) => setWhatWentWell(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Positive aspects and successful elements
              </p>
            </div>

            {/* What To Improve */}
            <div className="space-y-3">
              <Label htmlFor="whatToImprove">What To Improve</Label>
              <Textarea
                id="whatToImprove"
                placeholder="What could be improved for future trades?"
                value={whatToImprove}
                onChange={(e) => setWhatToImprove(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Areas for improvement and future considerations
              </p>
            </div>
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="flex justify-end space-x-2 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
