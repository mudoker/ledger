'use client';

import { useState } from 'react';
import { ArrowRight, ShieldCheck, Sparkles, User, WifiOff } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { AppLogo } from '@/components/shared/app-logo';
import { GoogleIcon } from '@/components/shared/google-icon';
import { ModeToggle } from '@/components/layout/mode-toggle';
import { UiVersionSwitcher } from '@/components/shared/ui-version-switcher';
import { GlassButton, GlassSpecularCard } from '@/components/v2/ui/glass-primitives';
import { IS_DEV } from '@/lib/env';

export function V2LoginGate() {
  const { signInWithGoogle, offlineLogin, devLogin } = useAuthStore();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [showOfflineForm, setShowOfflineForm] = useState(false);
  const [error, setError] = useState('');

  const handleOfflineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Enter your email or display name');
      return;
    }
    setError('');
    await offlineLogin(email.trim(), name.trim());
  };

  return (
    <div className="flex min-h-[100dvh] flex-col px-4 sm:px-6 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] pt-[calc(env(safe-area-inset-top,0px)+0.85rem)]">
      {/* Minimal corner utility controls */}
      <div className="flex items-center justify-end gap-2">
        <UiVersionSwitcher compact />
        <ModeToggle />
      </div>

      {/* Centered Auth Card */}
      <div className="mx-auto my-auto w-full max-w-md space-y-6 py-8">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="v2-emblem flex h-14 w-14 items-center justify-center rounded-[20px]">
            <AppLogo className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="v2-page-title font-bold text-[var(--v2-text-primary)]">
              Welcome to Ledger
            </h1>
            <p className="mx-auto max-w-xs text-xs sm:text-sm text-[var(--v2-text-secondary)] leading-relaxed">
              Local-first bill splitting.
            </p>
          </div>
        </div>

        <GlassSpecularCard tier="prism" className="rounded-[28px] p-5 sm:p-6" contentClassName="space-y-5">
          <GlassButton
            type="button"
            variant="primary"
            size="lg"
            onClick={signInWithGoogle}
            className="w-full"
          >
            <GoogleIcon className="h-4 w-4 shrink-0" />
            <span>Continue with Google</span>
          </GlassButton>

          <div className="flex items-center gap-3 py-0.5">
            <div className="h-px flex-1 bg-[var(--v2-border)]" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--v2-text-muted)] shrink-0">
              Offline Access
            </span>
            <div className="h-px flex-1 bg-[var(--v2-border)]" />
          </div>

          {!showOfflineForm ? (
            <GlassButton
              type="button"
              variant="glass"
              size="md"
              onClick={() => setShowOfflineForm(true)}
              className="w-full h-11"
            >
              <WifiOff className="h-4 w-4 text-[var(--v2-text-secondary)]" />
              <span>Local Device Account</span>
            </GlassButton>
          ) : (
            <form onSubmit={handleOfflineSubmit} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="v2-offline-email"
                  className="text-[11px] font-semibold text-[var(--v2-text-secondary)] pl-1 block"
                >
                  Email or Display Name
                </label>
                <input
                  id="v2-offline-email"
                  placeholder="alex@example.com or Alex"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  className="v2-glass-input w-full h-10 rounded-xl px-3.5 text-xs font-medium"
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="v2-offline-name"
                  className="text-[11px] font-semibold text-[var(--v2-text-secondary)] pl-1 block"
                >
                  Full Name (Optional)
                </label>
                <input
                  id="v2-offline-name"
                  placeholder="Alex Henderson"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="v2-glass-input w-full h-10 rounded-xl px-3.5 text-xs font-medium"
                />
              </div>

              {error && (
                <p className="text-[11px] font-semibold text-rose-500 pl-1">{error}</p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <GlassButton
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => setShowOfflineForm(false)}
                >
                  Cancel
                </GlassButton>
                <GlassButton
                  type="submit"
                  variant="platinum"
                  size="md"
                  className="flex-1"
                >
                  <span>Start Session</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </GlassButton>
              </div>
            </form>
          )}

          {IS_DEV && (
            <div className="border-t border-[var(--v2-border)] pt-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--v2-text-muted)]">
                <Sparkles className="h-3 w-3 text-[var(--v2-accent)]" />
                <span>Dev Quick Access</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: 'Alex', email: 'alex@example.com' },
                  { name: 'Bob', email: 'bob@example.com' },
                  { name: 'Charlie', email: 'charlie@example.com' },
                ].map((dev) => (
                  <button
                    key={dev.email}
                    type="button"
                    onClick={() => devLogin(dev.email, dev.name)}
                    className="v2-glass-pill v2-pressable flex flex-col items-center gap-1 rounded-2xl py-2.5 px-2 text-[11px] font-semibold text-[var(--v2-text-primary)] hover:bg-[var(--v2-chip-hover)] cursor-pointer"
                  >
                    <User className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                    <span>{dev.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </GlassSpecularCard>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--v2-text-muted)] text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--v2-accent)] shrink-0" />
          <span>Stored locally unless shared.</span>
        </p>
      </div>
    </div>
  );
}
