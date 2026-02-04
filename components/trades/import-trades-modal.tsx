'use client';

import * as React from 'react';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useActivePortfolio } from '@/store/portfolio-store';
import { toast } from 'sonner';
import { useTriggerDashboardUpdate } from '@/hooks/use-dashboard-data';

interface ImportTradesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface ImportSummaryRow {
  rowNumber: number;
  reason: string;
}

interface ImportResponse {
  success?: boolean;
  imported?: number;
  warnings?: ImportSummaryRow[];
  errors?: ImportSummaryRow[];
  source?: string;
  delimiter?: string;
  error?: string;
  upgradeRequired?: string;
}

const MAX_ROWS_SHOWN = 6;

/**
 * Modal UI for selecting a CSV (MT4/MT5) and importing its trades into the active portfolio.
 *
 * Presents a file picker, validates presence of an active portfolio and a selected file, submits the CSV to the import API, displays import results (imported count, detected format, warnings, errors), triggers a dashboard refresh on success, and resets internal state when closed.
 *
 * @param open - Whether the modal is visible
 * @param onOpenChange - Callback invoked with the next open state when the modal is opened or closed
 * @param onSuccess - Optional callback invoked after a successful import
 * @returns The modal React element for importing trades from a CSV
 */
export function ImportTradesModal({ open, onOpenChange, onSuccess }: ImportTradesModalProps) {
  const activePortfolio = useActivePortfolio();
  const { triggerRefresh } = useTriggerDashboardUpdate();

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<ImportResponse | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setResult(null);
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error('Select a CSV file to continue.');
      return;
    }

    if (!activePortfolio?.id) {
      toast.error('Select an active portfolio before importing.');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('portfolioId', activePortfolio.id);

    try {
      setIsSubmitting(true);
      const response = await fetch('/api/trades/import', {
        method: 'POST',
        body: formData,
      });

      const data: ImportResponse = await response.json();

      if (!response.ok) {
        const message = data.error || 'Failed to import trades.';
        toast.error(message);
        setResult(data);
        return;
      }

      setResult(data);
      const count = data.imported ?? 0;
      toast.success(`Imported ${count} trade${count === 1 ? '' : 's'} successfully.`);
      triggerRefresh();
      onSuccess?.();
    } catch (error) {
      console.error('CSV import failed:', error);
      toast.error('Unexpected error while importing trades.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const closeModal = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedFile(null);
      setResult(null);
    }
    onOpenChange(nextOpen);
  };

  const renderSummary = () => {
    if (!result) return null;

    const warnings = result.warnings ?? [];
    const errors = result.errors ?? [];

    return (
      <div className="space-y-4">
        <div className="rounded-md border border-dashed border-neutral-300 dark:border-neutral-700 p-4 text-sm space-y-2">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>{result.imported ?? 0} trades processed</span>
          </div>
          {result.source && (
            <p className="text-neutral-600 dark:text-neutral-400">
              Detected format: <span className="font-medium uppercase">{result.source}</span>
              {result.delimiter && <> · Delimiter: <code>{result.delimiter}</code></>}
            </p>
          )}
        </div>

        {warnings.length > 0 && (
          <Alert variant="default" className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertDescription className="space-y-2">
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4" />
                <span>{warnings.length} row{warnings.length === 1 ? '' : 's'} skipped</span>
              </div>
              <ul className="list-disc list-inside space-y-1">
                {warnings.slice(0, MAX_ROWS_SHOWN).map((warning) => (
                  <li key={`warning-${warning.rowNumber}`}>
                    Row {warning.rowNumber}: {warning.reason}
                  </li>
                ))}
                {warnings.length > MAX_ROWS_SHOWN && (
                  <li>+ {warnings.length - MAX_ROWS_SHOWN} more</li>
                )}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {errors.length > 0 && (
          <Alert variant="destructive" className="space-y-2">
            <AlertDescription>
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4" />
                <span>{errors.length} import error{errors.length === 1 ? '' : 's'}</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {errors.slice(0, MAX_ROWS_SHOWN).map((error) => (
                  <li key={`error-${error.rowNumber}`}>
                    Row {error.rowNumber}: {error.reason}
                  </li>
                ))}
                {errors.length > MAX_ROWS_SHOWN && (
                  <li>+ {errors.length - MAX_ROWS_SHOWN} more</li>
                )}
              </ul>
            </AlertDescription>
          </Alert>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={closeModal}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import trades from CSV</DialogTitle>
          <DialogDescription>
            Upload export files from MT4 or MT5. Each import is limited to 500 rows and applies to the active portfolio.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="rounded-md border border-dashed border-neutral-300 dark:border-neutral-700 p-4 text-center">
            <div className="flex flex-col items-center gap-3">
              <FileSpreadsheet className="h-10 w-10 text-muted-foreground" />
              <div>
                <p className="font-medium">Select MT4/MT5 CSV file</p>
                <p className="text-sm text-muted-foreground">We automatically detect the format and clean unsupported rows.</p>
              </div>
              <Input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                disabled={isSubmitting}
              />
              {selectedFile && (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>
          </div>

          <div className="bg-neutral-50 dark:bg-neutral-900/60 rounded-md p-4 text-sm space-y-2">
            <p className="font-medium text-neutral-800 dark:text-neutral-200">Import tips</p>
            <ul className="list-disc list-inside space-y-1 text-neutral-700 dark:text-neutral-300">
              <li>Export trade history from MT4/MT5 using English headers.</li>
              <li>Remove balance or deposit rows if you do not want them imported.</li>
              <li>We record net profit and fees based on the CSV values.</li>
            </ul>
          </div>

          {result?.error && (
            <Alert variant="destructive">
              <AlertDescription>{result.error}</AlertDescription>
            </Alert>
          )}

          {renderSummary()}
        </div>

        <DialogFooter className="flex flex-col sm:flex-row sm:justify-end sm:space-x-2 space-y-2 sm:space-y-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => closeModal(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleImport}
            disabled={isSubmitting || !selectedFile}
          >
            <Upload className="mr-2 h-4 w-4" />
            {isSubmitting ? 'Importing...' : 'Import CSV'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}