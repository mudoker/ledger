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
  Info,
  Layers,
  Monitor,
  Palette,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useAppSettingsStore,
  type StorageMode,
  type UiVersion,
} from '@/store/useAppSettingsStore';
import { useTheme } from '@/components/layout/theme-provider';
import { useTranslation } from '@/lib/i18n';
import { AppLogo } from '@/components/shared/app-logo';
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
import { BlurText } from '@/components/v2/effects/v2-motion';
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCheckDot,
  GlassDirectionSwap,
  GlassSegmentedControl,
  GlassSpecularCard,
} from '@/components/v2/ui/glass-primitives';
import { cn } from '@/lib/utils';

type DocKey = 'privacy' | 'terms' | 'consent' | 'licenses';
const TAB_ORDER = ['appearance', 'workspace', 'about'] as const;
type SettingsTab = (typeof TAB_ORDER)[number];

const THEME_PREVIEWS = [
  {
    id: 'dark-emerald' as const,
    name: 'Midnight Sapphire',
    tag: 'Dark',
    bg: '#07090f',
    card: '#161c28',
    accent: '#d6c4a5',
    line: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'light' as const,
    name: 'Executive Pearl',
    tag: 'Light',
    bg: '#eceff4',
    card: '#ffffff',
    accent: '#243656',
    line: 'rgba(15,23,42,0.12)',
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

  const [[activeTab, tabDirection], setTabState] = useState<[SettingsTab, number]>([
    'appearance',
    1,
  ]);
  const [pendingStorageMode, setPendingStorageMode] = useState<StorageMode | null>(null);
  const [activeDoc, setActiveDoc] = useState<DocKey | null>(null);

  const changeTab = (next: SettingsTab) => {
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(next);
    if (prevIdx === nextIdx) return;
    setTabState([next, nextIdx > prevIdx ? 1 : -1]);
  };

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

  const isDarkSelected = theme === 'dark-emerald' || theme === 'dark-neon' || theme === 'dark';
  const isLightSelected = theme === 'light';
  const isSystemSelected = theme === 'system';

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
        right={<GlassBadge variant="accent">v{APP_METADATA.version}</GlassBadge>}
      />

      <main className="mx-auto w-full max-w-3xl px-4 sm:px-6 pt-2 pb-24 space-y-5">
        {/* Header + Segmented Navigation */}
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="v2-page-title font-bold text-[var(--v2-text-primary)]">
              <BlurText text="Settings" />
            </h1>
            <p className="mt-1 text-xs text-[var(--v2-text-secondary)]">
              Appearance, workspace &amp; legal.
            </p>
          </div>

          <GlassSegmentedControl
            layoutId="v2-app-settings-tabs"
            value={activeTab}
            onChange={changeTab}
            className="w-full sm:w-[320px]"
            options={[
              { id: 'appearance', label: 'Appearance', icon: Palette },
              { id: 'workspace', label: 'Workspace', icon: SlidersHorizontal },
              { id: 'about', label: 'About', icon: Info },
            ]}
          />
        </div>

        <GlassDirectionSwap activeKey={activeTab} direction={tabDirection}>
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Theme Preview Cards */}
              <section className="space-y-2.5">
                <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--v2-text-muted)]">
                  <Palette className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                  <span>Theme</span>
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {THEME_PREVIEWS.map((opt) => {
                    const selected =
                      opt.id === 'dark-emerald' ? isDarkSelected : isLightSelected;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTheme(opt.id)}
                        aria-pressed={selected}
                        className={cn(
                          'v2-pressable flex flex-col gap-3 rounded-[22px] p-3 text-left cursor-pointer border transition-colors',
                          selected
                            ? 'v2-glass-prism border-[var(--v2-accent-border)]'
                            : 'v2-glass border-[var(--v2-border)] hover:border-[var(--v2-border-strong)]'
                        )}
                      >
                        {/* Miniature canvas preview */}
                        <div
                          className="relative h-20 w-full overflow-hidden rounded-[14px] p-2.5 flex flex-col justify-between"
                          style={{
                            backgroundColor: opt.bg,
                            border: `1px solid ${opt.line}`,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="h-2 w-10 rounded-full"
                              style={{ backgroundColor: opt.accent }}
                            />
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: opt.accent, opacity: 0.7 }}
                            />
                          </div>
                          <div
                            className="h-9 w-full rounded-[9px] p-2 flex items-center justify-between"
                            style={{
                              backgroundColor: opt.card,
                              border: `1px solid ${opt.line}`,
                            }}
                          >
                            <span
                              className="h-1.5 w-12 rounded-full"
                              style={{ backgroundColor: opt.line }}
                            />
                            <span
                              className="h-3 w-7 rounded-full"
                              style={{ backgroundColor: opt.accent }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs sm:text-[13px] font-semibold text-[var(--v2-text-primary)]">
                              {opt.name}
                            </p>
                            <p className="text-[10px] text-[var(--v2-text-muted)]">
                              {opt.tag}
                            </p>
                          </div>
                          <GlassCheckDot checked={selected} />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* System Default row */}
                <button
                  type="button"
                  onClick={() => setTheme('system')}
                  aria-pressed={isSystemSelected}
                  className={cn(
                    'v2-glass v2-pressable flex w-full items-center justify-between gap-3 rounded-[20px] px-4 py-3 text-left cursor-pointer',
                    isSystemSelected && 'border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)]'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--v2-border)] bg-[var(--v2-chip-bg)] text-[var(--v2-accent)]">
                      <Monitor className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-[13px] font-semibold text-[var(--v2-text-primary)]">
                        System Default
                      </p>
                      <p className="text-[11px] text-[var(--v2-text-muted)]">
                        Follow device appearance
                      </p>
                    </div>
                  </div>
                  <GlassCheckDot checked={isSystemSelected} />
                </button>
              </section>

              {/* Interface Version */}
              <section className="space-y-2.5">
                <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--v2-text-muted)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                  <span>Interface Version</span>
                </h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'v2' as UiVersion,
                      title: 'Liquid Glass',
                      tag: 'v2',
                      icon: Sparkles,
                    },
                    {
                      id: 'v1' as UiVersion,
                      title: 'Classic',
                      tag: 'v1',
                      icon: Layers,
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = uiVersion === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectVersion(opt.id)}
                        aria-pressed={active}
                        className={cn(
                          'v2-glass v2-pressable flex items-center justify-between gap-2 rounded-[20px] px-3.5 py-3 text-left cursor-pointer',
                          active && 'border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)]'
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-4 w-4 text-[var(--v2-accent)] shrink-0" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--v2-text-primary)]">
                              {opt.title}
                            </p>
                            <p className="text-[10px] font-mono text-[var(--v2-text-muted)]">
                              {opt.tag}
                            </p>
                          </div>
                        </div>
                        <GlassCheckDot checked={active} />
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'workspace' && (
            <div className="space-y-6">
              {/* Storage & Sync */}
              <section className="space-y-2.5">
                <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--v2-text-muted)]">
                  <Database className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                  <span>Storage &amp; Sync</span>
                </h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'local' as StorageMode,
                      title: 'Local Only',
                      desc: 'On-device default',
                      icon: Database,
                    },
                    {
                      id: 'hybrid' as StorageMode,
                      title: 'Hybrid Sync',
                      desc: 'Offline-first + cloud',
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
                        aria-pressed={active}
                        className={cn(
                          'v2-glass v2-pressable flex flex-col gap-2 rounded-[20px] p-3.5 text-left cursor-pointer',
                          active && 'border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)]'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon className="h-4 w-4 text-[var(--v2-accent)] shrink-0" />
                            <p className="truncate text-xs font-semibold text-[var(--v2-text-primary)]">
                              {mode.title}
                            </p>
                          </div>
                          <GlassCheckDot checked={active} />
                        </div>
                        <p className="text-[11px] text-[var(--v2-text-secondary)]">
                          {mode.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Region & Currency (iOS Grouped Rows) */}
              <section className="space-y-2.5">
                <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--v2-text-muted)]">
                  <Globe className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                  <span>Region &amp; Currency</span>
                </h2>
                <GlassCard
                  tier="surface"
                  className="rounded-[22px] p-0 divide-y divide-[var(--v2-border)] overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Globe className="h-4 w-4 text-[var(--v2-accent)] shrink-0" />
                      <span className="text-xs sm:text-[13px] font-semibold text-[var(--v2-text-primary)]">
                        Language
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setLanguage('en')}
                        className={cn(
                          'v2-pressable inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold border cursor-pointer',
                          language === 'en'
                            ? 'v2-btn-platinum border-transparent'
                            : 'v2-glass-pill text-[var(--v2-text-primary)]'
                        )}
                      >
                        <CountryFlag countryCode="GB" className="w-3.5 h-2.5 rounded-[2px] shrink-0" />
                        <span>EN</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage('vi')}
                        className={cn(
                          'v2-pressable inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold border cursor-pointer',
                          language === 'vi'
                            ? 'v2-btn-platinum border-transparent'
                            : 'v2-glass-pill text-[var(--v2-text-primary)]'
                        )}
                      >
                        <CountryFlag countryCode="VN" className="w-3.5 h-2.5 rounded-[2px] shrink-0" />
                        <span>VI</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3.5 v2-workspace-scope">
                    <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                      <Coins className="h-4 w-4 text-[var(--v2-accent)] shrink-0" />
                      <span className="text-xs sm:text-[13px] font-semibold text-[var(--v2-text-primary)]">
                        Default Currency
                      </span>
                    </div>
                    <div className="w-40 sm:w-44 shrink-0">
                      <CurrencyDropdown
                        value={defaultCurrency}
                        onChange={(c) => setDefaultCurrency(c)}
                        variant="default"
                        className="h-9"
                      />
                    </div>
                  </div>
                </GlassCard>
              </section>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-6">
              {/* Brand Identity Prism Card */}
              <GlassSpecularCard tier="prism" className="rounded-[24px] p-5" contentClassName="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="v2-emblem flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
                    <AppLogo className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold tracking-tight text-[var(--v2-text-primary)]">
                      {APP_METADATA.name}
                    </h2>
                    <p className="mt-0.5 text-[11px] font-mono text-[var(--v2-text-secondary)]">
                      v{APP_METADATA.version} · Build {APP_METADATA.build}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[var(--v2-text-muted)] shrink-0">
                  {APP_METADATA.releaseDate}
                </span>
              </GlassSpecularCard>

              {/* Legal & Compliance */}
              <section className="space-y-2.5">
                <h2 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--v2-text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                  <span>Legal &amp; Compliance</span>
                </h2>
                <GlassCard
                  tier="surface"
                  className="rounded-[22px] p-0 divide-y divide-[var(--v2-border)] overflow-hidden"
                >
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
            </div>
          )}
        </GlassDirectionSwap>
      </main>

      {/* Storage Confirmation Modal */}
      <Dialog
        open={Boolean(pendingStorageMode)}
        onOpenChange={(open) => !open && setPendingStorageMode(null)}
      >
        <DialogContent showClose={true} className="max-w-md p-5 rounded-[26px] gap-4">
          <DialogHeader className="space-y-2 pr-8 text-left">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)] text-[var(--v2-accent)] shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <DialogTitle className="text-base font-bold text-[var(--v2-text-primary)]">
                {t.storageConfirmTitle}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs leading-relaxed text-[var(--v2-text-secondary)]">
              {pendingStorageMode === 'local' && t.storageConfirmLocalWarning}
              {pendingStorageMode === 'cloud' && t.storageConfirmCloudWarning}
              {pendingStorageMode === 'hybrid' && t.storageConfirmHybridWarning}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2 border-t border-[var(--v2-border)] gap-2 flex-row justify-end">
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
          className="max-w-2xl flex flex-col p-0 gap-0 rounded-[26px] overflow-hidden"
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
