'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CloseTradeModalProps {
  tradeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
}

export function CloseTradeModal({ tradeId, open, onOpenChange, onClose }: CloseTradeModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Close Trade</DialogTitle>
        </DialogHeader>
        <Alert>
          <AlertDescription>
            Close trade functionality is coming soon. Trade ID: {tradeId}
          </AlertDescription>
        </Alert>
      </DialogContent>
    </Dialog>
  );
}