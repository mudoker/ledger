'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CloudUpload, ShieldCheck, Users, Globe, Check, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BillVisibility } from '@/lib/local-db/types';

interface EnableSharingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (visibility: BillVisibility) => Promise<void> | void;
  participantCount?: number;
}

export function EnableSharingModal({
  open,
  onOpenChange,
  onConfirm,
  participantCount = 0,
}: EnableSharingModalProps) {
  const [selectedVisibility, setSelectedVisibility] = useState<BillVisibility>('public');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenChange = (val: boolean) => {
    if (!val) {
      setSelectedVisibility('public');
    }
    onOpenChange(val);
  };

  const handleFinalConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm(selectedVisibility);
      handleOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showClose={true} className="max-w-md p-5 rounded-2xl sm:rounded-3xl bg-card border-border shadow-2xl gap-4">
        <DialogHeader className="space-y-2 pr-8 text-left">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <CloudUpload className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              <Eye className="w-3 h-3" /> Read-only
            </span>
          </div>
          <div>
            <DialogTitle className="text-base font-bold tracking-tight text-foreground">
              Share Bill
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Create a read-only link for this bill.
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Visibility Options */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setSelectedVisibility('public')}
            className={cn(
              'w-full p-3 rounded-2xl border text-left transition-colors flex items-start gap-3 cursor-pointer',
              selectedVisibility === 'public'
                ? 'bg-primary/10 border-primary/40 ring-1 ring-primary/25'
                : 'bg-muted/20 border-border/70 hover:bg-muted/40'
            )}
          >
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">Anyone with link</span>
                {selectedVisibility === 'public' && <Check className="w-4 h-4 text-primary shrink-0" />}
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                View-only access via link.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedVisibility('restricted')}
            className={cn(
              'w-full p-3 rounded-2xl border text-left transition-colors flex items-start gap-3 cursor-pointer',
              selectedVisibility === 'restricted'
                ? 'bg-primary/10 border-primary/40 ring-1 ring-primary/25'
                : 'bg-muted/20 border-border/70 hover:bg-muted/40'
            )}
          >
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">Participants only</span>
                {selectedVisibility === 'restricted' && <Check className="w-4 h-4 text-primary shrink-0" />}
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                View-only for listed members ({participantCount}).
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>Link holders can only view — editing stays owner-only.</span>
        </div>

        <DialogFooter className="pt-2 border-t border-border/50 gap-2 flex-row justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleOpenChange(false)}
            className="rounded-xl font-semibold text-xs h-9 px-3"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSubmitting}
            onClick={handleFinalConfirm}
            className="rounded-xl font-bold text-xs h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            {isSubmitting ? 'Creating...' : 'Create Link'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
