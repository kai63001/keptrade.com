'use client';

import * as React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmotionTracker } from './emotion-tracker';
import { toast } from 'sonner';
import { Upload, Trash2, Crown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useUserPlan } from '@/hooks/useUserPlan';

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
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!canUploadImages) {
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
            {/* Journal Entry */}
            <div className="space-y-3">
              <Label htmlFor="journalEntry">{t('trades.modal.journal.journalEntry')}</Label>
              <Textarea
                id="journalEntry"
                placeholder={t('trades.modal.journal.journalEntryPlaceholder')}
                value={journalEntry}
                onChange={(e) => setJournalEntry(e.target.value)}
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                {t('trades.modal.journal.journalEntryDescription')}
              </p>
            </div>

            {/* Quick Notes */}
            <div className="space-y-3">
              <Label htmlFor="quickNotes">{t('trades.modal.journal.quickNotes')}</Label>
              <Textarea
                id="quickNotes"
                placeholder={t('trades.modal.journal.quickNotesPlaceholder')}
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                {t('trades.modal.journal.quickNotesDescription')}
              </p>
            </div>

            {/* Lessons Learned */}
            <div className="space-y-3">
              <Label htmlFor="lessonsLearned">{t('trades.modal.journal.lessonsLearned')}</Label>
              <Textarea
                id="lessonsLearned"
                placeholder={t('trades.modal.journal.lessonsLearnedPlaceholder')}
                value={lessonsLearned}
                onChange={(e) => setLessonsLearned(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                {t('trades.modal.journal.lessonsLearnedDescription')}
              </p>
            </div>

            {/* What Went Well */}
            <div className="space-y-3">
              <Label htmlFor="whatWentWell">{t('trades.modal.journal.whatWentWell')}</Label>
              <Textarea
                id="whatWentWell"
                placeholder={t('trades.modal.journal.whatWentWellPlaceholder')}
                value={whatWentWell}
                onChange={(e) => setWhatWentWell(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                {t('trades.modal.journal.whatWentWellDescription')}
              </p>
            </div>

            {/* What To Improve */}
            <div className="space-y-3">
              <Label htmlFor="whatToImprove">{t('trades.modal.journal.whatToImprove')}</Label>
              <Textarea
                id="whatToImprove"
                placeholder={t('trades.modal.journal.whatToImprovePlaceholder')}
                value={whatToImprove}
                onChange={(e) => setWhatToImprove(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                {t('trades.modal.journal.whatToImproveDescription')}
              </p>
            </div>

            {/* Screenshots & Charts */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">{t('trades.modal.journal.screenshotsCharts')}</Label>
                {!canUploadImages && !planLoading && (
                  <div className="flex items-center space-x-1 text-amber-600">
                    <Crown className="w-4 h-4" />
                    <span className="text-xs font-medium">{t('common.premium')}</span>
                  </div>
                )}
              </div>
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  canUploadImages
                    ? 'border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600'
                    : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/50 cursor-not-allowed'
                }`}
                onClick={() => {
                  if (!canUploadImages && !planLoading) {
                    setShowUpgradeModal(true);
                  }
                }}
              >
                <div className="text-center">
                  <Upload className={`mx-auto h-8 w-8 mb-3 ${
                    canUploadImages ? 'text-neutral-400' : 'text-neutral-500'
                  }`} />
                  <div>
                    <label
                      htmlFor="file-upload"
                      className={`cursor-pointer ${
                        !canUploadImages ? 'pointer-events-none' : ''
                      }`}
                      onClick={(e) => {
                        if (!canUploadImages) {
                          e.preventDefault();
                          e.stopPropagation();
                        }
                      }}
                    >
                      <span className={`text-sm font-medium ${
                        canUploadImages
                          ? 'text-neutral-900 dark:text-white hover:text-neutral-700 dark:hover:text-neutral-300'
                          : 'text-neutral-500'
                      }`}>
                        {t('trades.modal.journal.clickToUpload')}
                      </span>
                      <p className={`text-xs mt-1 ${
                        canUploadImages ? 'text-muted-foreground' : 'text-neutral-500'
                      }`}>
                        {t('trades.modal.journal.uploadFormat')}
                      </p>
                      {!canUploadImages && !planLoading && (
                        <div className="flex items-center justify-center space-x-1 text-amber-600 mt-2">
                          <Crown className="w-4 h-4" />
                          <span className="text-xs font-medium">{t('common.upgradeToUpload')}</span>
                        </div>
                      )}
                      <input
                        id="file-upload"
                        name="file-upload"
                        type="file"
                        multiple
                        accept="image/*"
                        className="sr-only"
                        onChange={handleImageUpload}
                        disabled={!canUploadImages}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
            {/* Existing Images */}
            {trade?.files && trade.files.length > 0 && (
              <div className="space-y-4">
                <Label className="text-sm font-medium">{t('trades.edit.images.title')}</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {trade.files
                    .filter(file => !filesToRemove.includes(file.id))
                    .map((file) => (
                    <div key={file.id} className="relative group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={file.fileUrl}
                        alt={file.originalName}
                        className="w-full h-24 object-cover rounded-lg border border-neutral-200 dark:border-neutral-700"
                      />
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeExistingImage(file.id);
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 shadow-sm cursor-pointer z-10"
                        title={t('trades.edit.images.delete')}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-lg transition-colors" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Images Marked for Deletion */}
            {filesToRemove.length > 0 && (
              <div className="space-y-4">
                <Label className="text-sm font-medium text-red-600">Images to be Deleted</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {trade?.files?.filter(file => filesToRemove.includes(file.id))
                    .map((file) => (
                    <div key={file.id} className="relative group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={file.fileUrl}
                        alt={file.originalName}
                        className="w-full h-24 object-cover rounded-lg border-2 border-red-300 opacity-60"
                      />
                      <button
                        onClick={() => restoreImage(file.id)}
                        className="absolute -top-2 -right-2 bg-green-500 hover:bg-green-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                        title="Restore image"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </button>
                      <div className="absolute inset-0 bg-red-500/20 rounded-lg" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* New Images to Upload */}
            {uploadedImages.length > 0 && (
              <div className="space-y-4">
                <Label className="text-sm font-medium">{t('trades.edit.images.addImages')}</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {uploadedImages.map((file, index) => (
                    <div key={index} className="relative group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Upload ${index + 1}`}
                        className="w-full h-24 object-cover rounded-lg border border-neutral-200 dark:border-neutral-700"
                      />
                      <button
                        onClick={() => removeImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                        title={t('trades.edit.images.delete')}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-lg transition-colors" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No Images State */}
            {(!trade?.files || trade.files.length === 0) && uploadedImages.length === 0 && (
              <div className="text-center py-4">
                <div className="text-muted-foreground">
                  {t('trades.edit.images.noImages')}
                </div>
              </div>
            )}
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
