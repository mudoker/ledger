'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Lock, Trash2, ShieldCheck } from 'lucide-react';

interface DisableSharingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void> | void;
  isRevoking?: boolean;
}

export function DisableSharingModal({
  open,
  onOpenChange,
  onConfirm,
  isRevoking = false,
}: DisableSharingModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showClose={true} className="max-w-md p-5 rounded-2xl sm:rounded-3xl bg-card border-border shadow-2xl gap-4">
        <DialogHeader className="space-y-2 pr-8 text-left">
          <div className="w-9 h-9 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 flex items-center justify-center">
            <Trash2 className="w-4 h-4" />
          </div>
          <div>
            <DialogTitle className="text-base font-bold tracking-tight text-foreground">
              Revoke Share Link?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Deletes the cloud copy and revokes shared links.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Your local bill stays on this device.</span>
        </div>

        <DialogFooter className="pt-2 border-t border-border/50 gap-2 flex-row justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isRevoking}
            onClick={() => onOpenChange(false)}
            className="rounded-xl font-semibold text-xs h-9 px-3"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isRevoking}
            onClick={onConfirm}
            className="rounded-xl font-bold text-xs gap-1.5 h-9 px-4 bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isRevoking ? 'Revoking...' : 'Revoke Link'}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
