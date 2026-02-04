"use client";

import * as React from "react";
import { Upload, Wand2, Sparkles, StickyNote, Lightbulb, TrendingUp, Trash2, Undo2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { JOURNAL_FIELD_LIMITS } from "@/lib/constants/journal";

export type JournalField = "journalEntry" | "quickNotes" | "lessonsLearned" | "whatWentWell" | "whatToImprove";

export interface ExistingJournalFile {
  id: string;
  fileUrl: string;
  originalName: string;
}

type TranslationValues = Record<string, string | number | Date>;

interface JournalSectionProps {
  mode: "create" | "edit";
  values: Record<JournalField, string>;
  onFieldChange: (field: JournalField, value: string) => void;
  t: (key: string, values?: TranslationValues) => string;
  canUploadImages: boolean;
  loadingPlan?: boolean;
  uploadedImages?: File[];
  onAddImages?: (files: File[]) => void;
  onRemoveUploadedImage?: (index: number) => void;
  onRequestUpgrade?: () => void;
  existingFiles?: ExistingJournalFile[];
  filesMarkedForRemoval?: string[];
  onRemoveExistingFile?: (fileId: string) => void;
  onRestoreExistingFile?: (fileId: string) => void;
}

const quickTemplatesFallback = [
  "Entry met playbook criteria, but management can improve.",
  "Emotion check: calm pre-trade, anxious near target.",
  "Action item: revisit risk sizing before next session.",
];

const QUICK_TEMPLATE_KEYS = ["discipline", "setup", "emotion"] as const;

const fieldMeta: Array<{
  key: JournalField;
  icon: React.ComponentType<{ className?: string }>;
  rows: number;
}> = [
  { key: "journalEntry", icon: StickyNote, rows: 5 },
  { key: "quickNotes", icon: Wand2, rows: 3 },
  { key: "lessonsLearned", icon: Lightbulb, rows: 3 },
  { key: "whatWentWell", icon: TrendingUp, rows: 3 },
  { key: "whatToImprove", icon: Sparkles, rows: 3 },
];

/**
 * Render the journal entry section with editable fields, quick templates, and attachment management UI.
 *
 * Renders five journal text fields with per-field character limits and live counts, a quick-templates panel
 * (localized with a fallback), an upload area that respects plan/permission state, previews for pending uploads,
 * and a grid of existing attachments with remove/restore actions.
 *
 * @param mode - "create" or "edit" mode used to adjust labels and badges
 * @param values - Current string values for each journal field keyed by JournalField
 * @param onFieldChange - Callback invoked when a field value changes: (field, value) => void
 * @param t - Translation function for localized strings
 * @param canUploadImages - Whether the current user/plan is allowed to upload images
 * @param loadingPlan - True while plan/upload capability is being determined (temporarily disables upgrade prompt)
 * @param uploadedImages - Pending image File objects added in this session
 * @param onAddImages - Callback to add selected image files: (files: File[]) => void
 * @param onRemoveUploadedImage - Callback to remove a pending upload by index: (index: number) => void
 * @param onRequestUpgrade - Optional callback invoked when the user attempts to upload but lacks permission
 * @param existingFiles - List of already-stored attachments with id, fileUrl, and originalName
 * @param filesMarkedForRemoval - IDs of existing files currently marked for removal (soft-removed)
 * @param onRemoveExistingFile - Callback to mark an existing file for removal: (fileId: string) => void
 * @param onRestoreExistingFile - Callback to restore a previously marked-for-removal existing file: (fileId: string) => void
 *
 * @returns The JournalSection React element containing the full journal UI.
 */
export function JournalSection({
  mode,
  values,
  onFieldChange,
  t,
  canUploadImages,
  loadingPlan,
  uploadedImages = [],
  onAddImages,
  onRemoveUploadedImage,
  onRequestUpgrade,
  existingFiles = [],
  filesMarkedForRemoval = [],
  onRemoveExistingFile,
  onRestoreExistingFile,
}: JournalSectionProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const localeTemplates = React.useMemo(() => {
    const collected = QUICK_TEMPLATE_KEYS.map((key) => {
      const text = t(`journal.quickTemplates.${key}`);
      return text && !text.startsWith('journal.quickTemplates') ? text : null;
    }).filter((value): value is string => Boolean(value));

    return collected.length > 0 ? collected : quickTemplatesFallback;
  }, [t]);

  const handleFilesSelected = (files: FileList | File[]) => {
    if (!onAddImages || files.length === 0) return;
    onAddImages(Array.from(files));
  };

  const handleUploadClick = () => {
    if (!canUploadImages && !loadingPlan) {
      onRequestUpgrade?.();
      return;
    }
    fileInputRef.current?.click();
  };

  const renderTextarea = (key: JournalField, Icon: React.ComponentType<{ className?: string }>, rows: number) => {
    const value = values[key] || "";
    const limit = JOURNAL_FIELD_LIMITS[key];
    const remaining = Math.max(0, limit - value.length);
    const nearingLimit = remaining <= Math.max(25, Math.floor(limit * 0.1));
    return (
      <div key={key} className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900/5 dark:bg-neutral-100/10">
              <Icon className="h-4 w-4 text-neutral-700 dark:text-neutral-200" />
            </span>
            <div>
              <Label htmlFor={`journal-${key}`} className="text-sm font-medium">
                {t(`journal.${key}`)}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t(`journal.${key}Description`)}
              </p>
            </div>
          </div>
          <span className="text-xs text-muted-foreground">
            {t("journal.charactersUsed", { count: value.length })}
          </span>
        </div>
        <div className="relative">
          <Textarea
            id={`journal-${key}`}
            rows={rows}
            placeholder={t(`journal.${key}Placeholder`)}
            value={value}
            onChange={(event) => {
              const nextValue = event.target.value.slice(0, limit);
              onFieldChange(key, nextValue);
            }}
            maxLength={limit}
            className={cn(
              "min-h-[120px] resize-y",
              nearingLimit && "border-amber-500/70 focus-visible:ring-amber-500/40"
            )}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{t("journal.characterLimit", { count: limit })}</span>
          <span
            className={cn(
              "font-medium",
              remaining === 0 && "text-red-500",
              remaining > 0 && nearingLimit && "text-amber-600"
            )}
          >
            {remaining > 0
              ? t("journal.charactersRemaining", { count: remaining })
              : t("journal.charactersExceeded")}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-neutral-200/60 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            <Sparkles className="h-4 w-4" />
            {t("journal.sectionIntroTitle")}
          </div>
          <p className="text-sm text-neutral-700 dark:text-neutral-200">
            {t("journal.sectionIntroDescription")}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px,1fr]">
        <div className="space-y-4">
          <div className="rounded-lg border border-dashed border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                  {t("journal.quickTemplatesTitle")}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {t("journal.quickTemplatesDescription")}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {localeTemplates.map((template, index) => (
                <Button
                  key={`${template}-${index}`}
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="text-xs"
                  onClick={() => {
                    const limit = JOURNAL_FIELD_LIMITS.quickNotes;
                    const prefix = values.quickNotes ? `${values.quickNotes}${values.quickNotes.endsWith('\n') ? '' : '\n'}` : '';
                    const combined = `${prefix}${template}`.slice(0, limit);
                    onFieldChange("quickNotes", combined);
                  }}
                >
                  {template}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {fieldMeta.map(({ key, icon, rows }) => renderTextarea(key, icon, rows))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
              {t("journal.attachmentsTitle")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("journal.attachmentsDescription")}
            </p>
          </div>
          {!canUploadImages && !loadingPlan && (
            <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-600">
              {t("journal.attachmentsUpgrade")}
            </Badge>
          )}
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={handleUploadClick}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleUploadClick();
            }
          }}
          className={cn(
            "relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors",
            canUploadImages
              ? "border-neutral-300 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500"
              : "border-neutral-200 text-neutral-400 dark:border-neutral-800 dark:text-neutral-600"
          )}
        >
          <Upload className="h-8 w-8" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-neutral-900 dark:text-white">
              {t("journal.attachmentsCta")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("journal.uploadFormat")}
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            className="sr-only"
            multiple
            accept="image/*"
            onChange={(event) => {
              const files = event.target.files;
              if (!files || files.length === 0) return;
              if (!canUploadImages && !loadingPlan) {
                onRequestUpgrade?.();
                event.target.value = '';
                return;
              }
              handleFilesSelected(files);
              event.target.value = '';
            }}
          />
        </div>

        {existingFiles.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs uppercase">
                {mode === 'edit' ? t('journal.currentAttachmentsLabel') : t('journal.attachmentsTitle')}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {t('journal.currentAttachmentsDescription')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {existingFiles.map((file) => {
                const markedForRemoval = filesMarkedForRemoval.includes(file.id);
                return (
                  <div
                    key={file.id}
                    className={cn(
                      "group relative overflow-hidden rounded-lg border",
                      markedForRemoval
                        ? "border-red-300/80 bg-red-50/40 dark:border-red-800/70 dark:bg-red-900/20"
                        : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={file.fileUrl}
                      alt={file.originalName}
                      className="h-28 w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-left text-xs text-white">
                      <p className="line-clamp-1 font-medium">{file.originalName}</p>
                    </div>
                    <div className="absolute right-2 top-2 flex gap-2">
                      {markedForRemoval ? (
                        <button
                          type="button"
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500 text-white shadow-sm"
                          onClick={() => onRestoreExistingFile?.(file.id)}
                          title={t('journal.restoreAttachment')}
                        >
                          <Undo2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                          onClick={() => onRemoveExistingFile?.(file.id)}
                          title={t('journal.removeAttachment')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {markedForRemoval && (
                      <div className="absolute inset-0 bg-red-600/10" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {uploadedImages.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs uppercase">
                {t('journal.pendingUploadsLabel')}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {t('journal.pendingUploadsDescription')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {uploadedImages.map((file, index) => (
                <div key={`${file.name}-${index}`} className="group relative overflow-hidden rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="h-28 w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-left text-xs text-white">
                    <p className="line-clamp-1 font-medium">{file.name}</p>
                  </div>
                  <button
                    type="button"
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                    onClick={() => onRemoveUploadedImage?.(index)}
                    title={t('journal.removeAttachment')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {existingFiles.length === 0 && uploadedImages.length === 0 && (
          <div className="rounded-md border border-dashed border-neutral-200 bg-neutral-50 p-4 text-center text-xs text-muted-foreground dark:border-neutral-800 dark:bg-neutral-900/40">
            {t('journal.attachmentsEmpty')}
          </div>
        )}
      </div>
    </div>
  );
}