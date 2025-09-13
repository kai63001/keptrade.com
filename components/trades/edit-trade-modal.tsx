'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface EditTradeModalProps {
  tradeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
}

export function EditTradeModal({ tradeId, open, onOpenChange, onClose }: EditTradeModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Trade</DialogTitle>
        </DialogHeader>
        <Alert>
          <AlertDescription>
            Edit trade functionality is coming soon. Trade ID: {tradeId}
          </AlertDescription>
        </Alert>
      </DialogContent>
    </Dialog>
  );
}