'use client';

import * as React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmotionTracker } from './emotion-tracker';
import { toast } from 'sonner';
import { Crown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useUserPlan } from '@/hooks/useUserPlan';
import { JournalField, JournalSection } from './journal-section';

type TranslationValues = Record<string, string | number | Date>;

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
    lessonsLearned: string | null;
    whatWentWell: string | null;
    whatToImprove: string | null;
  };
  files?: Array<{
    id: string;
    fileUrl: string;
    originalName: string;
    fileSize: number;
    mimeType: string;
  }>;
}

interface EditTradeModalProps {
  tradeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

/**
 * Edit modal for updating a trade's psychology, journal entries, and images.
 *
 * Loads the specified trade, allows editing psychology and journal fields (including image upload
 * gated by the user's plan), and saves updates back to the server.
 *
 * @param tradeId - The identifier of the trade to load and edit.
 * @param open - Whether the modal is visible.
 * @param onOpenChange - Called when the modal open state should change.
 * @param onSuccess - Optional callback invoked after a successful save.
 * @returns The dialog element that contains the edit UI for the specified trade.
 */
export function EditTradeModal({ tradeId, open, onOpenChange, onSuccess }: EditTradeModalProps) {
  const t = useTranslations();
  const { data: userPlan } = useUserPlan();
  const [isLoading, setIsLoading] = React.useState(true);

  // Check if user can upload images
  const canUploadImages = userPlan?.limits?.canUploadImages || false;
  const planLoading = !userPlan;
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

  // Image state
  const [uploadedImages, setUploadedImages] = React.useState<File[]>([]);
  const [filesToRemove, setFilesToRemove] = React.useState<string[]>([]);
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);

  
  const loadTradeData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/trades/${tradeId}`);
      if (!response.ok) {
        throw new Error('Failed to load trade data');
      }
      const responseData = await response.json();
      const tradeData = responseData.trade;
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
  }, [tradeId]);

  // Load trade data
  React.useEffect(() => {
    if (open && tradeId) {
      loadTradeData();
    }
  }, [open, tradeId, loadTradeData]);

  // Handle image upload
  const handleFilesSelected = React.useCallback((files: File[]) => {
    if (!canUploadImages) {
      setShowUpgradeModal(true);
      return;
    }
    if (files.length === 0) return;
    setUploadedImages((prev) => [...prev, ...files]);
  }, [canUploadImages]);

  // Remove uploaded image
  const removeImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Remove existing image
  const removeExistingImage = async (fileId: string) => {
    try {
      // Add to files to remove array
      setFilesToRemove(prev => {
        return [...prev, fileId];
      });
    } catch (error) {
      console.error('Error marking image for deletion:', error);
    }
  };

  // Restore a file marked for deletion
  const restoreImage = (fileId: string) => {
    setFilesToRemove(filesToRemove.filter(id => id !== fileId));
  };

  const handleJournalFieldChange = (field: JournalField, value: string) => {
    switch (field) {
      case 'journalEntry':
        setJournalEntry(value);
        break;
      case 'quickNotes':
        setQuickNotes(value);
        break;
      case 'lessonsLearned':
        setLessonsLearned(value);
        break;
      case 'whatWentWell':
        setWhatWentWell(value);
        break;
      case 'whatToImprove':
        setWhatToImprove(value);
        break;
      default:
        break;
    }
  };

  const tJournal = React.useCallback(
    (key: string, values?: TranslationValues) => t(`trades.modal.${key}`, values),
    [t]
  );

  const handleSave = async () => {
    try {
      setIsSaving(true);

      const formData = new FormData();

      // Add psychology and journal data
      const updateData = {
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
        },
        removeFileIds: filesToRemove.length > 0 ? filesToRemove : []
      };

      formData.append('payload', JSON.stringify(updateData));

      // Add new images only if user can upload them
      if (canUploadImages && uploadedImages.length > 0) {
        uploadedImages.forEach((file) => {
          formData.append('screenshots', file);
        });
      } else if (uploadedImages.length > 0) {
        // Clear uploaded images if user can't upload them
        setUploadedImages([]);
      }

      const response = await fetch(`/api/trades/${tradeId}`, {
        method: 'PUT',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('API Error:', errorData);
        throw new Error(errorData.error || 'Failed to update trade');
      }

      await response.json();

      toast.success(t('trades.edit.messages.updateSuccess'));
      // Reset state after successful save
      setFilesToRemove([]);
      setUploadedImages([]);
      onSuccess?.();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating trade:', error);
      toast.error(t('trades.edit.messages.updateError'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{t('trades.edit.title')}</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">{t('trades.edit.loading')}</p>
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
            <DialogTitle>{t('trades.edit.title')}</DialogTitle>
          </DialogHeader>
          <Alert>
            <AlertDescription>
              {t('trades.edit.loadError')}
            </AlertDescription>
          </Alert>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[95vh] w-full overflow-y-auto sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>{t('trades.edit.title')} - {trade.symbol}</DialogTitle>
        </DialogHeader>

        

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic">{t('trades.modal.sections.basicInfo')}</TabsTrigger>
            <TabsTrigger value="psychology">{t('trades.modal.sections.psychology')}</TabsTrigger>
            <TabsTrigger value="journal">{t('trades.modal.sections.journal')}</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="text-sm text-muted-foreground">
               {t('trades.modal.sections.basicInfoDescription')}
             </div>
             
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
             
             <div className="text-sm text-muted-foreground">
               Note: Basic trade information (symbol, type, quantity, entry price) cannot be modified. Use the psychology and journal tabs to update trade analysis and notes.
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
            <JournalSection
              mode="edit"
              values={{
                journalEntry,
                quickNotes,
                lessonsLearned,
                whatWentWell,
                whatToImprove,
              }}
              onFieldChange={handleJournalFieldChange}
              t={tJournal}
              canUploadImages={Boolean(canUploadImages)}
              loadingPlan={planLoading}
              uploadedImages={uploadedImages}
              onAddImages={handleFilesSelected}
              onRemoveUploadedImage={removeImage}
              onRequestUpgrade={() => setShowUpgradeModal(true)}
              existingFiles={trade?.files ?? []}
              filesMarkedForRemoval={filesToRemove}
              onRemoveExistingFile={removeExistingImage}
              onRestoreExistingFile={restoreImage}
            />
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="flex justify-end space-x-2 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            {t('trades.edit.buttons.cancel')}
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? t('trades.edit.buttons.saving') : t('trades.edit.buttons.save')}
          </Button>
        </div>

        {/* Upgrade Modal */}
        {showUpgradeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex items-center justify-center w-12 h-12 mx-auto bg-amber-100 dark:bg-amber-900/20 rounded-full mb-4">
                <Crown className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <h3 className="text-lg font-semibold text-center mb-2">
                {t('common.upgradeRequired')}
              </h3>
              <p className="text-muted-foreground text-center mb-6">
                {t('trades.modal.upgrade.imageUploadFeature')}
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="outline"
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1"
                >
                  {t('common.maybeLater')}
                </Button>
                <Button
                  onClick={() => {
                    window.location.href = '/dashboard/upgrade';
                  }}
                  className="flex-1 bg-amber-600 hover:bg-amber-700"
                >
                  {t('common.upgradeNow')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}