'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { CalendarIcon, Shield } from 'lucide-react';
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

interface SlCloseModalProps {
  tradeId: string;
  currentStopLoss: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
}

export function SlCloseModal({ 
  tradeId, 
  currentStopLoss, 
  open, 
  onOpenChange, 
  onClose 
}: SlCloseModalProps) {
  const [loading, setLoading] = useState(false);
  const [slData, setSlData] = useState({
    stopLossPrice: currentStopLoss || '',
    executionTime: new Date(),
    notes: ''
  });
  const [errors, setErrors] = useState<string[]>([]);

  // Update stop loss price when currentStopLoss changes
  useEffect(() => {
    setSlData(prev => ({
      ...prev,
      stopLossPrice: currentStopLoss || ''
    }));
  }, [currentStopLoss]);

  const validateForm = (): string[] => {
    const newErrors: string[] = [];

    if (!slData.stopLossPrice || parseFloat(slData.stopLossPrice) <= 0) {
      newErrors.push('Stop Loss price is required and must be greater than 0');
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
      // First, update trade stop loss if it's different from current
      const needsSlUpdate = slData.stopLossPrice !== (currentStopLoss || '');
      
      if (needsSlUpdate) {
        const updateResponse = await fetch(`/api/trades/${tradeId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            stopLoss: slData.stopLossPrice
          }),
        });

        if (!updateResponse.ok) {
          throw new Error('Failed to update stop loss');
        }
      }

      // Then, close the trade at stop loss
      const closeResponse = await fetch(`/api/trades/${tradeId}/close-sl`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stopLossPrice: parseFloat(slData.stopLossPrice),
          executionTime: slData.executionTime.toISOString(),
          notes: slData.notes || null
        }),
      });

      const result = await closeResponse.json();

      if (!closeResponse.ok) {
        throw new Error(result.error || 'Failed to close trade at stop loss');
      }

      toast.success('Trade closed at Stop Loss successfully!');
      
      // Reset form
      setSlData({
        stopLossPrice: currentStopLoss || '',
        executionTime: new Date(),
        notes: ''
      });
      setErrors([]);
      
      onClose();
    } catch (error) {
      console.error('Error closing trade at SL:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to close trade');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSlData({
      stopLossPrice: currentStopLoss || '',
      executionTime: new Date(),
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
            <Shield className="w-5 h-5 text-red-600" />
            Stop Loss Hit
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
          {/* Stop Loss Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sl-price">Stop Loss Price *</Label>
              <Input
                id="sl-price"
                type="number"
                step="0.00001"
                placeholder="Enter stop loss price"
                value={slData.stopLossPrice}
                onChange={(e) => setSlData(prev => ({ ...prev, stopLossPrice: e.target.value }))}
              />
              {currentStopLoss && slData.stopLossPrice !== currentStopLoss && (
                <p className="text-sm text-blue-600">
                  Original SL: ${parseFloat(currentStopLoss).toFixed(2)} → Will be updated to ${parseFloat(slData.stopLossPrice || '0').toFixed(2)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Execution Date & Time</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !slData.executionTime && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {slData.executionTime ? format(slData.executionTime, "PPP p") : <span>Pick date and time</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={slData.executionTime}
                    onSelect={(date) => {
                      if (date) {
                        const currentTime = slData.executionTime || new Date();
                        const newDateTime = new Date(date);
                        newDateTime.setHours(currentTime.getHours());
                        newDateTime.setMinutes(currentTime.getMinutes());
                        setSlData(prev => ({ ...prev, executionTime: newDateTime }));
                      }
                    }}
                    initialFocus
                  />
                  <div className="border-t pt-3 mt-3 px-3 pb-3">
                    <Label className="text-sm font-medium">Time</Label>
                    <Input
                      type="time"
                      value={slData.executionTime ? format(slData.executionTime, 'HH:mm') : ''}
                      onChange={(e) => {
                        const [hours, minutes] = e.target.value.split(':').map(Number);
                        const newDateTime = new Date(slData.executionTime || new Date());
                        newDateTime.setHours(hours);
                        newDateTime.setMinutes(minutes);
                        setSlData(prev => ({ ...prev, executionTime: newDateTime }));
                      }}
                      className="mt-1"
                    />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sl-notes">Notes (Optional)</Label>
            <Textarea
              id="sl-notes"
              placeholder="Additional notes about the stop loss execution..."
              value={slData.notes}
              onChange={(e) => setSlData(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
            />
          </div>

          {/* Info Alert */}
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              This will close the entire trade at the stop loss price and mark it as CANCELLED.
              {slData.stopLossPrice !== (currentStopLoss || '') && (
                <span className="block mt-2 text-blue-600">
                  The trade&apos;s stop loss will be updated before closing.
                </span>
              )}
            </AlertDescription>
          </Alert>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t">
          <Button variant="outline" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-red-600 hover:bg-red-700">
            {loading ? 'Executing SL...' : 'Execute Stop Loss'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}