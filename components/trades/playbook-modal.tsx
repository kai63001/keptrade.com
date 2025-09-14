'use client';

import * as React from 'react';
import { BookOpen, Target, Shield, AlertTriangle, FileText, Lightbulb } from 'lucide-react';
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
  DialogFooter,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { type Playbook } from '@/lib/db/schema';

interface PlaybookModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playbook?: Playbook | null; // null for create, Playbook for edit
  onSuccess?: () => void;
}

export function PlaybookModal({ 
  open, 
  onOpenChange, 
  playbook = null, 
  onSuccess 
}: PlaybookModalProps) {
  const t = useTranslations('trades.playbook');
  const isEditing = Boolean(playbook);
  
  // Form state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<string[]>([]);
  
  const [formData, setFormData] = React.useState({
    name: '',
    description: '',
    setup: '',
    entryRules: '',
    exitRules: '',
    riskManagement: '',
    notes: '',
    isActive: true,
  });

  // Initialize form data when playbook prop changes
  React.useEffect(() => {
    if (playbook) {
      setFormData({
        name: playbook.name || '',
        description: playbook.description || '',
        setup: playbook.setup || '',
        entryRules: playbook.entryRules || '',
        exitRules: playbook.exitRules || '',
        riskManagement: playbook.riskManagement || '',
        notes: playbook.notes || '',
        isActive: playbook.isActive ?? true,
      });
    } else {
      setFormData({
        name: '',
        description: '',
        setup: '',
        entryRules: '',
        exitRules: '',
        riskManagement: '',
        notes: '',
        isActive: true,
      });
    }
    setValidationErrors([]);
  }, [playbook, open]);

  const handleInputChange = (field: keyof typeof formData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear validation errors when user starts typing
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
  };

  const validateForm = (): string[] => {
    const errors: string[] = [];
    
    if (!formData.name.trim()) {
      errors.push('Playbook name is required');
    }
    
    if (formData.name.trim().length > 100) {
      errors.push('Playbook name must be 100 characters or less');
    }

    if (formData.description && formData.description.length > 500) {
      errors.push('Description must be 500 characters or less');
    }

    return errors;
  };

  const handleSubmit = async () => {
    setValidationErrors([]);
    
    const errors = validateForm();
    if (errors.length > 0) {
      setValidationErrors(errors);
      toast.error(errors[0]);
      return;
    }

    setIsSubmitting(true);

    try {
      const url = isEditing ? `/api/playbooks/${playbook!.id}` : '/api/playbooks';
      const method = isEditing ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          setup: formData.setup.trim() || null,
          entryRules: formData.entryRules.trim() || null,
          exitRules: formData.exitRules.trim() || null,
          riskManagement: formData.riskManagement.trim() || null,
          notes: formData.notes.trim() || null,
          isActive: formData.isActive,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || `Failed to ${isEditing ? 'update' : 'create'} playbook`);
      }

      toast.success(`Playbook ${isEditing ? 'updated' : 'created'} successfully!`);
      onSuccess?.();
      onOpenChange(false);
      
    } catch (error) {
      console.error('Error saving playbook:', error);
      toast.error(error instanceof Error ? error.message : `Failed to ${isEditing ? 'update' : 'create'} playbook`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            {isEditing ? 'Edit Playbook' : 'Create New Playbook'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 py-4">
          {validationErrors.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Basic Information</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">
                  Playbook Name *
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="e.g., Breakout Strategy, Swing Trading Setup"
                  maxLength={100}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  {formData.name.length}/100 characters
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Brief description of this trading strategy..."
                  rows={2}
                  maxLength={500}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  {formData.description.length}/500 characters
                </p>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Active Status</Label>
                  <p className="text-xs text-muted-foreground">
                    Active playbooks appear in the selector
                  </p>
                </div>
                <Switch
                  checked={formData.isActive}
                  onCheckedChange={(checked) => handleInputChange('isActive', checked)}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Setup & Entry */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Setup & Entry</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="setup" className="text-sm font-medium">
                  Market Setup
                </Label>
                <Textarea
                  id="setup"
                  value={formData.setup}
                  onChange={(e) => handleInputChange('setup', e.target.value)}
                  placeholder="Describe the market conditions and setup requirements..."
                  rows={3}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="entryRules" className="text-sm font-medium">
                  Entry Rules
                </Label>
                <Textarea
                  id="entryRules"
                  value={formData.entryRules}
                  onChange={(e) => handleInputChange('entryRules', e.target.value)}
                  placeholder="Specific conditions that must be met to enter a trade..."
                  rows={3}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Exit & Risk Management */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Exit & Risk Management</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="exitRules" className="text-sm font-medium">
                  Exit Rules
                </Label>
                <Textarea
                  id="exitRules"
                  value={formData.exitRules}
                  onChange={(e) => handleInputChange('exitRules', e.target.value)}
                  placeholder="When and how to exit trades (take profit, stop loss criteria)..."
                  rows={3}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="riskManagement" className="text-sm font-medium">
                  Risk Management
                </Label>
                <Textarea
                  id="riskManagement"
                  value={formData.riskManagement}
                  onChange={(e) => handleInputChange('riskManagement', e.target.value)}
                  placeholder="Position sizing, risk-reward ratios, maximum loss limits..."
                  rows={3}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Additional Notes */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Additional Notes</h3>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="notes" className="text-sm font-medium">
                Notes & Tips
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Any additional notes, tips, or lessons learned about this strategy..."
                rows={3}
                className="w-full"
              />
            </div>
          </div>

          {isEditing && playbook && (
            <div className="bg-muted/50 rounded-lg p-3 text-sm text-muted-foreground">
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium">Performance Stats:</span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="font-medium">Usage Count</div>
                  <div>{playbook.usageCount} trades</div>
                </div>
                <div>
                  <div className="font-medium">Success Rate</div>
                  <div>
                    {playbook.successRate 
                      ? `${parseFloat(playbook.successRate).toFixed(0)}%` 
                      : 'N/A'
                    }
                  </div>
                </div>
                <div>
                  <div className="font-medium">Avg P&L</div>
                  <div>
                    {playbook.avgPnl 
                      ? `$${parseFloat(playbook.avgPnl).toFixed(2)}`
                      : 'N/A'
                    }
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? `${isEditing ? 'Updating' : 'Creating'}...`
              : `${isEditing ? 'Update' : 'Create'} Playbook`
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}