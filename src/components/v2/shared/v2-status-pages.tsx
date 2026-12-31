'use client';

import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Home,
  Loader2,
  Lock,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { GlassButton, GlassSpecularCard } from '@/components/v2/ui/glass-primitives';

export function V2UnavailableBillPage({
  onGoHome,
  message,
}: {
  onGoHome: () => void;
  message?: string;
}) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <GlassSpecularCard tier="prism" className="w-full max-w-md rounded-[28px] p-6 text-center" contentClassName="space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] border border-rose-500/25 bg-rose-500/12 text-rose-500">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold tracking-tight text-[var(--v2-text-primary)]">
            Shared Bill Unavailable
          </h1>
          <p className="text-xs sm:text-sm text-[var(--v2-text-secondary)] leading-relaxed">
            {message || 'This link was revoked, made private, or deleted.'}
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--v2-border)] bg-[var(--v2-surface-soft)] p-3.5 text-left">
          <Lock className="h-4 w-4 text-[var(--v2-accent)] shrink-0 mt-0.5" />
          <p className="text-[11px] text-[var(--v2-text-secondary)] leading-relaxed">
            Private or revoked records cannot be accessed.
          </p>
        </div>

        <GlassButton variant="primary" size="lg" onClick={onGoHome} className="w-full">
          <Home className="h-4 w-4" />
          <span>Return to Ledger</span>
        </GlassButton>
      </GlassSpecularCard>
    </div>
  );
}

export function V2AccessDeniedPage({
  billId,
  billName,
  onBackToHome,
}: {
  billId?: string;
  billName?: string;
  onBackToHome: () => void;
}) {
  const user = useAuthStore((s) => s.user);
  const [requesterName, setRequesterName] = useState(user?.name || '');
  const [requesterEmail, setRequesterEmail] = useState(user?.email || '');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [notified, setNotified] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billId) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/bills/${billId}/request-access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterName: requesterName.trim() || undefined,
          requesterEmail: requesterEmail.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to request access');
      setIsSuccess(true);
      setNotified(Boolean(data.notified));
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to send request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <GlassSpecularCard tier="prism" className="w-full max-w-lg rounded-[28px] p-6 text-center" contentClassName="space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] border border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)] text-[var(--v2-accent)]">
          <Lock className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold tracking-tight text-[var(--v2-text-primary)]">
            Access Restricted
          </h1>
          <p className="text-xs sm:text-sm text-[var(--v2-text-secondary)] leading-relaxed">
            {billName
              ? `Permission required to view "${billName}".`
              : 'Private bill — invited members only.'}
          </p>
        </div>

        {isSuccess ? (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-left flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Request Submitted
              </p>
              <p className="text-[11px] text-[var(--v2-text-secondary)] leading-relaxed">
                {notified ? (
                  <span className="inline-flex items-center gap-1">
                    <BellRing className="h-3 w-3 inline" /> Push notification sent to the owner.
                  </span>
                ) : (
                  'Your request is recorded for owner approval.'
                )}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRequestAccess} className="space-y-3 rounded-2xl border border-[var(--v2-border)] bg-[var(--v2-surface-soft)] p-4 text-left">
            {errorMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-2.5 text-xs text-rose-500">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="v2-req-name" className="text-[11px] font-semibold text-[var(--v2-text-secondary)]">
                  Your Name
                </label>
                <input
                  id="v2-req-name"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="v2-glass-input w-full h-9 rounded-xl px-3 text-xs"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="v2-req-email" className="text-[11px] font-semibold text-[var(--v2-text-secondary)]">
                  Your Email
                </label>
                <input
                  id="v2-req-email"
                  type="email"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  className="v2-glass-input w-full h-9 rounded-xl px-3 text-xs"
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="v2-req-note" className="text-[11px] font-semibold text-[var(--v2-text-secondary)]">
                Note (Optional)
              </label>
              <input
                id="v2-req-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Shared dinner table"
                className="v2-glass-input w-full h-9 rounded-xl px-3 text-xs"
              />
            </div>
            <GlassButton
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting || !billId}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Request Access</span>
                </>
              )}
            </GlassButton>
          </form>
        )}

        <GlassButton variant="ghost" size="sm" onClick={onBackToHome} className="mx-auto">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Home</span>
        </GlassButton>
      </GlassSpecularCard>
    </div>
  );
}
