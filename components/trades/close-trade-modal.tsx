'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { CalendarIcon, X } from 'lucide-react';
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

interface CloseTradeModalProps {
  tradeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
}

export function CloseTradeModal({ tradeId, open, onOpenChange, onClose }: CloseTradeModalProps) {
  const [loading, setLoading] = useState(false);
  const [closeData, setCloseData] = useState({
    price: '',
    quantity: '',
    fees: '',
    executionTime: new Date(),
    reason: '',
    notes: ''
  });
  const [errors, setErrors] = useState<string[]>([]);

  const validateForm = (): string[] => {
    const newErrors: string[] = [];

    if (!closeData.price || parseFloat(closeData.price) <= 0) {
      newErrors.push('Close price is required and must be greater than 0');
    }
    
    if (!closeData.quantity || parseFloat(closeData.quantity) <= 0) {
      newErrors.push('Quantity is required and must be greater than 0');
    }
    
    if (closeData.fees && parseFloat(closeData.fees) < 0) {
      newErrors.push('Fees cannot be negative');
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
      const response = await fetch(`/api/trades/${tradeId}/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          price: parseFloat(closeData.price),
          quantity: parseFloat(closeData.quantity),
          fees: closeData.fees ? parseFloat(closeData.fees) : 0,
          executionTime: closeData.executionTime.toISOString(),
          reason: closeData.reason || 'Manual close',
          notes: closeData.notes || null
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to close trade');
      }

      toast.success('Trade closed successfully!');
      
      // Reset form
      setCloseData({
        price: '',
        quantity: '',
        fees: '',
        executionTime: new Date(),
        reason: '',
        notes: ''
      });
      setErrors([]);
      
      onClose();
    } catch (error) {
      console.error('Error closing trade:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to close trade');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setCloseData({
      price: '',
      quantity: '',
      fees: '',
      executionTime: new Date(),
      reason: '',
      notes: ''
    });
    setErrors([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <X className="w-5 h-5" />
            Close Trade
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
          {/* Close Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="close-price">Close Price *</Label>
              <Input
                id="close-price"
                type="number"
                step="0.00001"
                placeholder="Enter close price"
                value={closeData.price}
                onChange={(e) => setCloseData(prev => ({ ...prev, price: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="close-quantity">Quantity to Close *</Label>
              <Input
                id="close-quantity"
                type="number"
                step="0.01"
                placeholder="Enter quantity"
                value={closeData.quantity}
                onChange={(e) => setCloseData(prev => ({ ...prev, quantity: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="close-fees">Fees (Optional)</Label>
              <Input
                id="close-fees"
                type="number"
                step="0.01"
                placeholder="Enter fees"
                value={closeData.fees}
                onChange={(e) => setCloseData(prev => ({ ...prev, fees: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Execution Date & Time</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !closeData.executionTime && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {closeData.executionTime ? format(closeData.executionTime, "PPP p") : <span>Pick date and time</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={closeData.executionTime}
                    onSelect={(date) => {
                      if (date) {
                        const currentTime = closeData.executionTime || new Date();
                        const newDateTime = new Date(date);
                        newDateTime.setHours(currentTime.getHours());
                        newDateTime.setMinutes(currentTime.getMinutes());
                        setCloseData(prev => ({ ...prev, executionTime: newDateTime }));
                      }
                    }}
                    initialFocus
                  />
                  <div className="border-t pt-3 mt-3 px-3 pb-3">
                    <Label className="text-sm font-medium">Time</Label>
                    <Input
                      type="time"
                      value={closeData.executionTime ? format(closeData.executionTime, 'HH:mm') : ''}
                      onChange={(e) => {
                        const [hours, minutes] = e.target.value.split(':').map(Number);
                        const newDateTime = new Date(closeData.executionTime || new Date());
                        newDateTime.setHours(hours);
                        newDateTime.setMinutes(minutes);
                        setCloseData(prev => ({ ...prev, executionTime: newDateTime }));
                      }}
                      className="mt-1"
                    />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="close-reason">Reason for Closing</Label>
            <Input
              id="close-reason"
              placeholder="e.g., Take Profit, Stop Loss, Manual Close"
              value={closeData.reason}
              onChange={(e) => setCloseData(prev => ({ ...prev, reason: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="close-notes">Notes (Optional)</Label>
            <Textarea
              id="close-notes"
              placeholder="Additional notes about this close..."
              value={closeData.notes}
              onChange={(e) => setCloseData(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t">
          <Button variant="outline" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? 'Closing...' : 'Close Trade'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
