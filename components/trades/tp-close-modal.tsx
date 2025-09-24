'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { CalendarIcon, Target, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { useUserPlan } from '@/hooks/useUserPlan';
import { UpgradeModal } from '@/components/ui/upgrade-modal';

interface TakeProfitLevel {
  id: string;
  level: number;
  price: string;
  quantity: string;
  isHit: boolean;
  hitTime: string | null;
  actualPrice: string | null;
}

interface TpCloseModalProps {
  tradeId: string;
  currentTpLevels: TakeProfitLevel[];
  currentQuantity: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
}

interface TpLevel {
  id: string;
  price: string;
  quantity: string;
  isHit: boolean;
}

export function TpCloseModal({ 
  tradeId, 
  currentTpLevels, 
  currentQuantity,
  open, 
  onOpenChange, 
  onClose 
}: TpCloseModalProps) {
  const [loading, setLoading] = useState(false);
  const [tpLevels, setTpLevels] = useState<TpLevel[]>([]);
  const [executionTime, setExecutionTime] = useState(new Date());
  const [errors, setErrors] = useState<string[]>([]);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  
  const { data: userPlan, isLoading: planLoading } = useUserPlan();

  // Initialize TP levels from current trade data
  useEffect(() => {
    if (currentTpLevels.length > 0) {
      setTpLevels(currentTpLevels.map(tp => ({
        id: tp.id,
        price: tp.price,
        quantity: tp.quantity,
        isHit: tp.isHit
      })));
    } else {
      // Create default TP level if none exist
      setTpLevels([{
        id: '1',
        price: '',
        quantity: '',
        isHit: false
      }]);
    }
  }, [currentTpLevels]);

  const addTpLevel = () => {
    if (!userPlan?.limits.canUseAdvancedFeatures && tpLevels.length >= 1) {
      setShowUpgradeModal(true);
      return;
    }
    
    const newLevel: TpLevel = {
      id: Date.now().toString(),
      price: '',
      quantity: '',
      isHit: false
    };
    setTpLevels([...tpLevels, newLevel]);
  };

  const removeTpLevel = (id: string) => {
    // Prevent free users from removing their only TP level
    if (!userPlan?.limits.canUseAdvancedFeatures && tpLevels.length <= 1) {
      return;
    }
    setTpLevels(tpLevels.filter(tp => tp.id !== id));
  };

  const updateTpLevel = (id: string, field: keyof TpLevel, value: string | boolean) => {
    setTpLevels(tpLevels.map(tp => 
      tp.id === id ? { ...tp, [field]: value } : tp
    ));
  };

  const validateForm = (): string[] => {
    const newErrors: string[] = [];
    
    const hitLevels = tpLevels.filter(tp => tp.isHit);
    
    if (hitLevels.length === 0) {
      newErrors.push('At least one Take Profit level must be marked as hit');
    }

    hitLevels.forEach((tp, index) => {
      if (!tp.price || parseFloat(tp.price) <= 0) {
        newErrors.push(`TP Level ${index + 1}: Price is required and must be greater than 0`);
      }
      if (!tp.quantity || parseFloat(tp.quantity) <= 0) {
        newErrors.push(`TP Level ${index + 1}: Quantity is required and must be greater than 0`);
      }
    });

    const totalHitQuantity = hitLevels.reduce((sum, tp) => sum + parseFloat(tp.quantity || '0'), 0);
    const availableQuantity = parseFloat(currentQuantity);

    if (totalHitQuantity > availableQuantity) {
      newErrors.push(`Total hit quantity (${totalHitQuantity}) cannot exceed available quantity (${availableQuantity})`);
    }

    return newErrors;
  };

  const handleSubmit = async () => {
    const validationErrors = validateForm();
    setErrors(validationErrors);
    
    if (validationErrors.length > 0) {
      toast.error(validationErrors[0]);
      return;
    }

    setLoading(true);
    try {
      // Update TP levels first
      const updateResponse = await fetch(`/api/trades/${tradeId}/tp-levels`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          takeProfitLevels: tpLevels.map((tp, index) => ({
            level: index + 1,
            price: tp.price,
            quantity: tp.quantity,
            isHit: tp.isHit,
            hitTime: tp.isHit ? executionTime.toISOString() : null,
            actualPrice: tp.isHit ? tp.price : null
          }))
        }),
      });

      if (!updateResponse.ok) {
        throw new Error('Failed to update take profit levels');
      }

      // Then close the trade at TP levels
      const hitLevels = tpLevels.filter(tp => tp.isHit);
      const closeResponse = await fetch(`/api/trades/${tradeId}/close-tp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hitTakeProfitLevels: hitLevels.map(tp => ({
            price: parseFloat(tp.price),
            quantity: parseFloat(tp.quantity)
          })),
          executionTime: executionTime.toISOString(),
          notes: null
        }),
      });

      const result = await closeResponse.json();

      if (!closeResponse.ok) {
        throw new Error(result.error || 'Failed to close trade at take profit');
      }

      toast.success('Trade closed at Take Profit successfully!');
      
      // Reset form
  
      setExecutionTime(new Date());
      setErrors([]);
      
      onClose();
    } catch (error) {
      console.error('Error closing trade at TP:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to close trade');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setExecutionTime(new Date());
    setErrors([]);
    onOpenChange(false);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-green-600" />
            Take Profit Hit
          </DialogTitle>
        </DialogHeader>

        {errors.length > 0 && (
          <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium text-red-800 dark:text-red-200">
                  Please fix the following errors:
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm text-red-700 dark:text-red-300">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6">
          {/* Take Profit Levels */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Take Profit Levels</h3>
              <Button 
                onClick={addTpLevel} 
                size="sm" 
                variant="outline"
                disabled={planLoading}
                title={planLoading ? "Loading plan information..." : undefined}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add TP Level
              </Button>
            </div>

            {tpLevels.map((tp, index) => (
              <div key={tp.id} className="p-4 border border-green-200 dark:border-green-800 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium flex items-center gap-2">
                    TP {index + 1}
                    <input
                      type="checkbox"
                      checked={tp.isHit}
                      onChange={(e) => updateTpLevel(tp.id, 'isHit', e.target.checked)}
                      className="rounded"
                    />
                    <span className="text-sm text-muted-foreground">Hit</span>
                  </h4>
                  {tpLevels.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeTpLevel(tp.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Price *</Label>
                    <Input
                      type="number"
                      step="0.00001"
                      placeholder="Enter TP price"
                      value={tp.price}
                      onChange={(e) => updateTpLevel(tp.id, 'price', e.target.value)}
                      disabled={!tp.isHit}
                      className={tp.isHit ? '' : 'opacity-50'}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Quantity *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="Enter quantity"
                      value={tp.quantity}
                      onChange={(e) => updateTpLevel(tp.id, 'quantity', e.target.value)}
                      disabled={!tp.isHit}
                      className={tp.isHit ? '' : 'opacity-50'}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Execution Time */}
          <div className="space-y-2">
            <Label>Execution Date & Time</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !executionTime && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {executionTime ? format(executionTime, "PPP p") : <span>Pick date and time</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={executionTime}
                  onSelect={(date) => {
                    if (date) {
                      const currentTime = executionTime || new Date();
                      const newDateTime = new Date(date);
                      newDateTime.setHours(currentTime.getHours());
                      newDateTime.setMinutes(currentTime.getMinutes());
                      setExecutionTime(newDateTime);
                    }
                  }}
                  initialFocus
                />
                <div className="border-t pt-3 mt-3 px-3 pb-3">
                  <Label className="text-sm font-medium">Time</Label>
                  <Input
                    type="time"
                    value={executionTime ? format(executionTime, 'HH:mm') : ''}
                    onChange={(e) => {
                      const [hours, minutes] = e.target.value.split(':').map(Number);
                      const newDateTime = new Date(executionTime || new Date());
                      newDateTime.setHours(hours);
                      newDateTime.setMinutes(minutes);
                      setExecutionTime(newDateTime);
                    }}
                    className="mt-1"
                  />
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Info Alert */}
          <Alert>
            <Target className="h-4 w-4" />
            <AlertDescription>
              Only checked &quot;Hit&quot; take profit levels will be executed. The trade will be partially or fully closed based on the total quantity of hit TP levels.
            </AlertDescription>
          </Alert>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t">
          <Button variant="outline" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-green-600 hover:bg-green-700">
            {loading ? 'Executing TP...' : 'Execute Take Profit'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>

      {/* Upgrade Modal */}
      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        feature="multiple-targets"
        customMessage="Free plan users can only add 1 take profit level. Upgrade to add multiple take profit targets."
      />
    </>
  );
}