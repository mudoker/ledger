'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Coins,
  Database,
  FileText,
  Globe,
  Layers,
  Monitor,
  Moon,
  Palette,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useAppSettingsStore,
  type StorageMode,
  type UiVersion,
} from '@/store/useAppSettingsStore';
import { useTheme, type Theme } from '@/components/layout/theme-provider';
import { useTranslation } from '@/lib/i18n';
import { CurrencyDropdown } from '@/components/shared/currency-dropdown';
import { CountryFlag } from '@/components/shared/country-flag';
import {
  APP_METADATA,
  OPEN_SOURCE_LICENSES,
  PRIVACY_CONSENT_DISCLOSURE,
  PRIVACY_POLICY,
  TERMS_OF_SERVICE,
} from '@/constants/app-info';
import { MarkdownViewer } from '@/components/ui/markdown-viewer';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { V2ScrollTopBar } from '@/components/v2/shell/v2-shell';
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCheckDot,
} from '@/components/v2/ui/glass-primitives';
import { cn } from '@/lib/utils';

type DocKey = 'privacy' | 'terms' | 'consent' | 'licenses';

const V2_THEME_OPTIONS: Array<{
  id: Theme;
  label: string;
  sublabel: string;
  icon: typeof Moon;
}> = [
  {
    id: 'dark-emerald',
    label: 'Midnight Sapphire',
    sublabel: 'Dark champagne & sapphire glass',
    icon: Moon,
  },
  {
    id: 'light',
    label: 'Executive Pearl',
    sublabel: 'Crisp pearl & midnight slate',
    icon: Sun,
  },
  {
    id: 'system',
    label: 'System Default',
    sublabel: 'Matches device preference',
    icon: Monitor,
  },
];

export function V2AppSettingsPage({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const {
    storageMode,
    setStorageMode,
    language,
    setLanguage,
    defaultCurrency,
    setDefaultCurrency,
    uiVersion,
    setUiVersion,
  } = useAppSettingsStore();
  const { theme, setTheme } = useTheme();

  const [pendingStorageMode, setPendingStorageMode] = useState<StorageMode | null>(null);
  const [activeDoc, setActiveDoc] = useState<DocKey | null>(null);

  const handleSelectStorage = (mode: StorageMode) => {
    if (mode === storageMode) return;
    setPendingStorageMode(mode);
  };

  const confirmStorageChange = () => {
    if (!pendingStorageMode) return;
    setStorageMode(pendingStorageMode);
    toast(pendingStorageMode === 'local' ? 'Switched to Local Only' : 'Switched to Hybrid Sync');
    setPendingStorageMode(null);
  };

  const handleSelectVersion = (next: UiVersion) => {
    if (next === uiVersion) return;
    setUiVersion(next);
  };

  const docMeta: Record<DocKey, { title: string; subtitle: string }> = {
    privacy: { title: t.privacyPolicy, subtitle: 'Local-first storage & data handling' },
    terms: { title: t.termsOfService, subtitle: 'Usage agreement & disclaimers' },
    consent: { title: t.dataConsent, subtitle: 'Processing scope & revocation rights' },
    licenses: { title: t.licenses, subtitle: 'Open-source dependencies' },
  };

  return (
    <div className="flex min-h-[100dvh] flex-1 flex-col">
      <V2ScrollTopBar
        left={
          <button
            type="button"
            onClick={onBack}
            aria-label={t.back}
            className="v2-glass-pill v2-pressable inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[var(--v2-text-primary)] cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.back}</span>
          </button>
        }
        centerTitle="Settings"
        right={
          <GlassBadge variant="accent">
            v{APP_METADATA.version}
          </GlassBadge>
        }
      />

      <main className="mx-auto w-full max-w-3xl px-4 sm:px-6 pt-2 pb-24 space-y-6">
        <div>
          <h1 className="v2-page-title font-bold text-[var(--v2-text-primary)]">
            {t.settingsTitle}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--v2-text-secondary)]">
            Appearance, storage, and legal.
          </p>
        </div>

        {/* 1. Interface Version */}
        <section className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-xs font-semibold text-[var(--v2-text-secondary)] px-1">
            <Layers className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
            <span>Interface Version</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                id: 'v2' as UiVersion,
                title: 'Liquid Glass v2',
                desc: 'Sapphire & Pearl glass',
              },
              {
                id: 'v1' as UiVersion,
                title: 'Classic v1',
                desc: 'Original workspace',
              },
            ].map((opt) => {
              const active = uiVersion === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectVersion(opt.id)}
                  className={cn(
                    'v2-glass v2-pressable rounded-[22px] p-4 text-left flex items-center justify-between gap-3 cursor-pointer',
                    active && 'border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)]'
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--v2-text-primary)]">
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--v2-text-secondary)]">
                      {opt.desc}
                    </p>
                  </div>
                  <GlassCheckDot checked={active} />
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Appearance */}
        <section className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-xs font-semibold text-[var(--v2-text-secondary)] px-1">
            <Palette className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
            <span>{t.appearanceTitle}</span>
          </h2>
          <GlassCard tier="surface" className="rounded-[24px] p-0 divide-y divide-[var(--v2-border)] overflow-hidden">
            {V2_THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active =
                opt.id === 'dark-emerald'
                  ? theme === 'dark-emerald' || theme === 'dark-neon' || theme === 'dark'
                  : theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className="v2-pressable flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[var(--v2-surface-soft)] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--v2-border)] bg-[var(--v2-chip-bg)] text-[var(--v2-accent)]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--v2-text-primary)]">
                        {opt.label}
                      </p>
                      <p className="truncate text-[11px] text-[var(--v2-text-muted)]">
                        {opt.sublabel}
                      </p>
                    </div>
                  </div>
                  <GlassCheckDot checked={active} />
                </button>
              );
            })}
          </GlassCard>
        </section>

        {/* 3. Storage & Sync */}
        <section className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-xs font-semibold text-[var(--v2-text-secondary)] px-1">
            <Database className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
            <span>{t.storageSectionTitle}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                id: 'local' as StorageMode,
                title: 'Local Only',
                desc: 'Saved on device; share per bill.',
                icon: Database,
              },
              {
                id: 'hybrid' as StorageMode,
                title: 'Hybrid Sync',
                desc: 'Offline-first with cloud sync.',
                icon: Layers,
              },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = storageMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleSelectStorage(mode.id)}
                  className={cn(
                    'v2-glass v2-pressable rounded-[22px] p-4 text-left flex flex-col gap-2 cursor-pointer',
                    active && 'border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--v2-border)] bg-[var(--v2-chip-bg)] text-[var(--v2-accent)]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <GlassCheckDot checked={active} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--v2-text-primary)]">
                      {mode.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--v2-text-secondary)] leading-relaxed">
                      {mode.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Region & Default Currency */}
        <section className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-xs font-semibold text-[var(--v2-text-secondary)] px-1">
            <Globe className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
            <span>{t.languageTitle}</span>
          </h2>
          <GlassCard tier="surface" className="rounded-[24px] p-4 sm:p-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--v2-text-secondary)]">
                Display Language
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={cn(
                    'v2-pressable inline-flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-semibold cursor-pointer',
                    language === 'en'
                      ? 'v2-btn-platinum border-transparent'
                      : 'v2-glass-pill text-[var(--v2-text-primary)]'
                  )}
                >
                  <CountryFlag countryCode="GB" className="w-4 h-3 rounded-[2px] shrink-0" />
                  <span>English</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('vi')}
                  className={cn(
                    'v2-pressable inline-flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-semibold cursor-pointer',
                    language === 'vi'
                      ? 'v2-btn-platinum border-transparent'
                      : 'v2-glass-pill text-[var(--v2-text-primary)]'
                  )}
                >
                  <CountryFlag countryCode="VN" className="w-4 h-3 rounded-[2px] shrink-0" />
                  <span>Tiếng Việt</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 v2-workspace-scope">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--v2-text-secondary)]">
                <Coins className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                <span>Default Currency</span>
              </p>
              <CurrencyDropdown
                value={defaultCurrency}
                onChange={(c) => setDefaultCurrency(c)}
                variant="default"
                className="h-10"
              />
            </div>
          </GlassCard>
        </section>

        {/* 5. Legal & Compliance (Formal Editorial List) */}
        <section className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-xs font-semibold text-[var(--v2-text-secondary)] px-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
            <span>{t.appInfoTitle}</span>
          </h2>
          <GlassCard tier="surface" className="rounded-[24px] p-0 divide-y divide-[var(--v2-border)] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 text-xs">
              <span className="font-semibold text-[var(--v2-text-primary)]">Application Build</span>
              <span className="font-mono text-[var(--v2-text-muted)]">
                {APP_METADATA.name} v{APP_METADATA.version} ({APP_METADATA.build})
              </span>
            </div>

            {[
              { id: 'privacy' as DocKey, label: t.privacyPolicy, icon: ShieldCheck },
              { id: 'terms' as DocKey, label: t.termsOfService, icon: FileText },
              { id: 'consent' as DocKey, label: t.dataConsent, icon: Sparkles },
              { id: 'licenses' as DocKey, label: t.licenses, icon: Scale },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setActiveDoc(row.id)}
                  className="v2-pressable flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[var(--v2-surface-soft)] cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-xs sm:text-[13px] font-semibold text-[var(--v2-text-primary)]">
                    <Icon className="h-4 w-4 text-[var(--v2-accent)] shrink-0" />
                    <span>{row.label}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[var(--v2-text-muted)] shrink-0" />
                </button>
              );
            })}
          </GlassCard>
        </section>
      </main>

      {/* Storage Confirmation Modal */}
      <Dialog
        open={Boolean(pendingStorageMode)}
        onOpenChange={(open) => !open && setPendingStorageMode(null)}
      >
        <DialogContent className="max-w-md p-5 sm:p-6 rounded-[26px]">
          <DialogHeader className="space-y-2 text-left">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)] text-[var(--v2-accent)]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-bold text-[var(--v2-text-primary)]">
              {t.storageConfirmTitle}
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-[var(--v2-text-secondary)]">
              {pendingStorageMode === 'local' && t.storageConfirmLocalWarning}
              {pendingStorageMode === 'cloud' && t.storageConfirmCloudWarning}
              {pendingStorageMode === 'hybrid' && t.storageConfirmHybridWarning}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-3 gap-2 flex-row justify-end">
            <GlassButton variant="ghost" size="sm" onClick={() => setPendingStorageMode(null)}>
              {t.cancel}
            </GlassButton>
            <GlassButton variant="primary" size="sm" onClick={confirmStorageChange}>
              {t.applyChange}
            </GlassButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Formal Editorial Legal Document Modal */}
      <Dialog open={Boolean(activeDoc)} onOpenChange={(open) => !open && setActiveDoc(null)}>
        <DialogContent
          showClose={true}
          className="max-w-2xl flex flex-col p-0 rounded-[28px] overflow-hidden"
        >
          <DialogHeader className="shrink-0 border-b border-[var(--v2-border)] px-5 sm:px-6 pt-5 pb-4 text-left pr-12">
            <DialogTitle className="text-base sm:text-lg font-bold tracking-tight text-[var(--v2-text-primary)]">
              {activeDoc ? docMeta[activeDoc].title : ''}
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--v2-text-secondary)] mt-0.5">
              {activeDoc ? docMeta[activeDoc].subtitle : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 text-xs leading-relaxed text-[var(--v2-text-secondary)]">
            {activeDoc === 'privacy' && <MarkdownViewer content={PRIVACY_POLICY} hideFirstH1 />}
            {activeDoc === 'terms' && <MarkdownViewer content={TERMS_OF_SERVICE} hideFirstH1 />}
            {activeDoc === 'consent' && (
              <MarkdownViewer content={PRIVACY_CONSENT_DISCLOSURE} hideFirstH1 />
            )}
            {activeDoc === 'licenses' && (
              <div className="space-y-4">
                <p className="text-xs text-[var(--v2-text-secondary)]">
                  Open-source libraries used in {APP_METADATA.name} v{APP_METADATA.version}:
                </p>
                <div className="rounded-2xl border border-[var(--v2-border)] divide-y divide-[var(--v2-border)] overflow-hidden">
                  {OPEN_SOURCE_LICENSES.map((lic) => (
                    <div
                      key={lic.name}
                      className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--v2-surface-soft)]"
                    >
                      <span className="font-semibold text-[var(--v2-text-primary)]">{lic.name}</span>
                      <span className="font-mono text-[10px] font-semibold text-[var(--v2-accent)]">
                        {lic.license}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 border-t border-[var(--v2-border)] px-5 sm:px-6 py-3.5 flex-row items-center justify-between">
            <span className="font-mono text-[10px] text-[var(--v2-text-muted)]">
              Updated {APP_METADATA.releaseDate}
            </span>
            <GlassButton variant="primary" size="sm" onClick={() => setActiveDoc(null)}>
              {t.close}
            </GlassButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
