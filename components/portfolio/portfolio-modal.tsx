'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Loader2, TrendingUp, Wallet, DollarSign } from 'lucide-react';
import { Portfolio } from '@/lib/db/schema';
import { useCreatePortfolio, useUpdatePortfolio } from '@/store/portfolio-store';
import { usePortfolioLimits } from '@/hooks/usePortfolioLimits';
import { UpgradeModal } from '@/components/ui/upgrade-modal';

interface PortfolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  portfolio?: Portfolio | null;
  onSuccess?: () => void;
}

export function PortfolioModal({ 
  isOpen, 
  onClose, 
  mode, 
  portfolio, 
  onSuccess 
}: PortfolioModalProps) {
  const createPortfolio = useCreatePortfolio();
  const updatePortfolio = useUpdatePortfolio();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: portfolioLimits } = usePortfolioLimits();
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    accountType: 'DEMO' as 'DEMO' | 'LIVE' | 'FUNDED_ACCOUNT' | 'PERSONAL',
    balance: '10000.00',
    currency: 'USD' as 'USD' | 'EUR' | 'GBP' | 'THB'
  });

  // Reset form when modal opens/closes or portfolio changes
  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && portfolio) {
        setFormData({
          name: portfolio.name,
          description: portfolio.description || '',
          accountType: portfolio.accountType,
          balance: portfolio.balance,
          currency: portfolio.currency
        });
      } else {
        setFormData({
          name: '',
          description: '',
          accountType: 'DEMO',
          balance: '10000.00',
          currency: 'USD'
        });
      }
    }
  }, [isOpen, mode, portfolio]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Enforce portfolio limits for create mode
      if (mode === 'create' && portfolioLimits && !portfolioLimits.canCreate) {
        setUpgradeModalOpen(true);
        return;
      }

      if (mode === 'create') {
        await createPortfolio(formData);
      } else if (mode === 'edit' && portfolio) {
        await updatePortfolio(portfolio.id, {
          name: formData.name,
          description: formData.description,
          accountType: formData.accountType,
          balance: formData.balance,
          currency: formData.currency
        });
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Error saving portfolio:', error);
      alert(error instanceof Error ? error.message : 'Failed to save portfolio');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div>
              <DialogTitle>
                {mode === 'create' ? 'Create New Portfolio' : 'Edit Portfolio'}
              </DialogTitle>
              <DialogDescription>
                {mode === 'create' 
                  ? 'Set up a new trading portfolio to track your investments'
                  : 'Update your portfolio settings and information'
                }
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-6">
          {/* Portfolio Name */}
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-medium">
              Portfolio Name *
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="e.g., My Trading Portfolio"
              required
              disabled={isSubmitting}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium">
              Description (Optional)
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Describe your trading strategy or goals..."
              disabled={isSubmitting}
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Account Type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Account Type *</Label>
            <Select
              value={formData.accountType}
              onValueChange={(value) => handleInputChange('accountType', value as 'DEMO' | 'LIVE' | 'FUNDED_ACCOUNT' | 'PERSONAL')}
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DEMO">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-blue-500" />
                    <div>
                      <div className="font-medium">Demo Account</div>
                      <div className="text-xs text-muted-foreground">Practice with virtual money</div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="LIVE">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-green-500" />
                    <div>
                      <div className="font-medium">Live Account</div>
                      <div className="text-xs text-muted-foreground">Trade with real money</div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="FUNDED_ACCOUNT">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-purple-500" />
                    <div>
                      <div className="font-medium">Funded Account</div>
                      <div className="text-xs text-muted-foreground">Prop firm or institutional funding</div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="PERSONAL">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-orange-500" />
                    <div>
                      <div className="font-medium">Personal Account</div>
                      <div className="text-xs text-muted-foreground">Personal trading account</div>
                    </div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Starting Balance */}
            <div className="space-y-2">
              <Label htmlFor="balance" className="text-sm font-medium">
                Balance *
              </Label>
              <Input
                id="balance"
                type="number"
                step="0.01"
                min="0"
                value={formData.balance}
                onChange={(e) => handleInputChange('balance', e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            {/* Currency */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Currency *</Label>
              <Select
                value={formData.currency}
                onValueChange={(value) => handleInputChange('currency', value)}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD - US Dollar</SelectItem>
                  <SelectItem value="EUR">EUR - Euro</SelectItem>
                  <SelectItem value="GBP">GBP - British Pound</SelectItem>
                  <SelectItem value="JPY">JPY - Japanese Yen</SelectItem>
                  <SelectItem value="THB">THB - Thai Baht</SelectItem>
                  <SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
                  <SelectItem value="CAD">CAD - Canadian Dollar</SelectItem>
                  <SelectItem value="CHF">CHF - Swiss Franc</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button 
              type="button" 
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={isSubmitting || !formData.name.trim()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {mode === 'create' ? 'Creating...' : 'Saving...'}
                </>
              ) : (
                mode === 'create' ? 'Create Portfolio' : 'Save Changes'
              )}
            </Button>
          </div>
        </form>

        {/* Help Text for Create Mode */}
        {mode === 'create' && (
          <div className="mt-6 p-3 bg-muted/50 rounded-lg">
            <h4 className="font-medium text-sm mb-2">💡 Portfolio Tips:</h4>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Demo accounts are perfect for practicing strategies</li>
              <li>• You can create separate portfolios for different markets</li>
              <li>• Balance can be updated later as your account grows</li>
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
    <UpgradeModal
      open={upgradeModalOpen}
      onOpenChange={setUpgradeModalOpen}
      feature="unlimited-portfolios"
      customMessage={portfolioLimits?.upgradeMessage}
      currentPlan={portfolioLimits?.planType}
    />
    </>
  );
}