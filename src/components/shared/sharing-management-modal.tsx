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
import {
  Share2,
  Copy,
  Check,
  ExternalLink,
  Users,
  Globe,
  Trash2,
  Lock,
  Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BillVisibility, LocalPerson } from '@/lib/local-db/types';

interface SharingManagementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visibility: BillVisibility;
  shareUrl: string;
  people: LocalPerson[];
  onToggleVisibility: (newVisibility: BillVisibility) => Promise<void> | void;
  onRequestDisableSharing: () => void;
  isUpdatingVisibility?: boolean;
}

export function SharingManagementModal({
  open,
  onOpenChange,
  visibility,
  shareUrl,
  people,
  onToggleVisibility,
  onRequestDisableSharing,
  isUpdatingVisibility = false,
}: SharingManagementModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showClose={true} className="max-w-md p-5 rounded-2xl sm:rounded-3xl bg-card border-border shadow-2xl gap-4">
        <DialogHeader className="space-y-2 pr-8 text-left pb-3 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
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
              {visibility === 'public'
                ? 'Anyone with this link can view (read-only).'
                : 'Listed participants can view when signed in.'}
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Share URL Preview & Copy Row */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-muted/30 px-3 h-10">
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Share link"
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 bg-transparent text-[11px] font-mono text-muted-foreground outline-none truncate"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={handleCopy}
              className={cn(
                'flex-1 h-9 rounded-xl font-bold text-xs gap-1.5 transition-colors',
                copied
                  ? 'bg-emerald-600 text-white hover:bg-emerald-600'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90'
              )}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Link Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Link
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => window.open(shareUrl, '_blank')}
              className="h-9 w-9 rounded-xl border-border hover:bg-muted shrink-0"
              title="Open preview"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Access Mode Segmented Toggle */}
        <div className="space-y-2 pt-3 border-t border-border/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Access Mode
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isUpdatingVisibility}
              onClick={() => onToggleVisibility('public')}
              className={cn(
                'p-2.5 rounded-xl border text-left transition-colors flex flex-col gap-0.5 cursor-pointer disabled:opacity-60',
                visibility === 'public'
                  ? 'bg-primary/10 border-primary/40 text-foreground ring-1 ring-primary/25'
                  : 'bg-muted/20 border-border/60 hover:bg-muted/40 text-muted-foreground'
              )}
            >
              <div className="flex items-center gap-1.5">
                <Globe className={cn('w-3.5 h-3.5', visibility === 'public' ? 'text-primary' : 'text-muted-foreground')} />
                <span className="text-xs font-bold">Anyone with link</span>
              </div>
              <span className="text-[10px] text-muted-foreground leading-tight">Read-only</span>
            </button>

            <button
              type="button"
              disabled={isUpdatingVisibility}
              onClick={() => onToggleVisibility('restricted')}
              className={cn(
                'p-2.5 rounded-xl border text-left transition-colors flex flex-col gap-0.5 cursor-pointer disabled:opacity-60',
                visibility === 'restricted'
                  ? 'bg-primary/10 border-primary/40 text-foreground ring-1 ring-primary/25'
                  : 'bg-muted/20 border-border/60 hover:bg-muted/40 text-muted-foreground'
              )}
            >
              <div className="flex items-center gap-1.5">
                <Users className={cn('w-3.5 h-3.5', visibility === 'restricted' ? 'text-primary' : 'text-muted-foreground')} />
                <span className="text-xs font-bold">Participants only</span>
              </div>
              <span className="text-[10px] text-muted-foreground leading-tight">Read-only</span>
            </button>
          </div>
        </div>

        {/* Authorized Participants List */}
        {visibility === 'restricted' && (
          <div className="space-y-1.5 pt-2 border-t border-border/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Lock className="w-3 h-3 text-primary" /> Whitelisted ({people.length})
            </span>
            <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-xl bg-muted/20 border border-border/50">
              {people.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 text-xs py-0.5 px-1">
                  <span className="font-semibold text-foreground truncate">{p.name}</span>
                  <span className="text-[10px] text-muted-foreground truncate">{p.email || 'Local'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <DialogFooter className="pt-3 border-t border-border/60 flex-row items-center justify-between gap-2 sm:justify-between sm:space-x-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRequestDisableSharing}
            className="rounded-xl font-semibold text-xs gap-1.5 h-9 px-3 text-destructive border-destructive/25 hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Revoke Link</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="rounded-xl font-bold text-xs h-9 px-4 bg-foreground text-background hover:bg-foreground/90"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
