'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  Crown,
  Folder,
  FolderPlus,
  Github,
  Globe,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  Receipt,
  Search,
  Settings,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useBillStore } from '@/store/useBillStore';
import { useGroupStore } from '@/store/useGroupStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppSettingsStore } from '@/store/useAppSettingsStore';
import { AppLogo } from '@/components/shared/app-logo';
import { AuthButton } from '@/components/layout/auth-button';
import { ModeToggle } from '@/components/layout/mode-toggle';
import { UiVersionSwitcher } from '@/components/shared/ui-version-switcher';
import { CreateBillModal, type CreateBillFormData } from '@/components/shared/create-bill-modal';
import { CreateGroupModal } from '@/components/shared/create-group-modal';
import { FuzzySearchModal } from '@/components/shared/fuzzy-search-modal';
import { DeleteConfirmationModal } from '@/components/shared/delete-confirmation-modal';
import { SwipeableCard } from '@/components/shared/swipeable-card';
import { PullToRefresh } from '@/components/shared/pull-to-refresh';
import { MoneyDisplay } from '@/components/shared/money-display';
import { formatConciseRelativeTime, formatCurrency } from '@/lib/format';
import { calculateBillTotals } from '@/lib/common-data-model';
import { fetchVndRates, useVndRates } from '@/lib/currency';
import { BlurText } from '@/components/v2/effects/v2-motion';
import { V2ScrollTopBar } from '@/components/v2/shell/v2-shell';
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassDirectionSwap,
  GlassEmptyState,
  GlassMetricStrip,
  GlassSegmentedControl,
  GlassSpecularCard,
} from '@/components/v2/ui/glass-primitives';
import type { BillSharingStatus, BillVisibility } from '@/lib/local-db/types';
import { cn } from '@/lib/utils';

interface V2LandingPageProps {
  onNewBill: (data: CreateBillFormData) => void;
  onSelectBill: (id: string | 'current') => void;
  onSelectGroup?: (id: string) => void;
  onLoadDemo?: () => void;
  onOpenSettings?: () => void;
}

function StatusPill({
  sharingStatus,
  visibility,
}: {
  sharingStatus?: BillSharingStatus;
  visibility?: BillVisibility;
}) {
  if (sharingStatus === 'local') {
    return (
      <GlassBadge variant="default">
        <Shield className="h-2.5 w-2.5 text-[var(--v2-accent)]" />
        <span>Local</span>
      </GlassBadge>
    );
  }
  if (sharingStatus === 'shared' && visibility === 'public') {
    return (
      <GlassBadge variant="slate">
        <Globe className="h-2.5 w-2.5" />
        <span>Public</span>
      </GlassBadge>
    );
  }
  if (sharingStatus === 'shared' && visibility === 'restricted') {
    return (
      <GlassBadge variant="emerald">
        <Users className="h-2.5 w-2.5" />
        <span>Shared</span>
      </GlassBadge>
    );
  }
  if (sharingStatus === 'revocation_pending') {
    return (
      <GlassBadge variant="accent">
        <AlertTriangle className="h-2.5 w-2.5" />
        <span>Pending</span>
      </GlassBadge>
    );
  }
  return null;
}

function V2LedgerRowCard({
  title,
  amount,
  currency,
  subtitle,
  icon: Icon,
  role,
  sharingStatus,
  visibility,
  groupName,
  timestamp,
  location,
  extraMeta,
  isDraft,
  onClick,
  onDelete,
}: {
  title: string;
  amount?: number;
  currency?: string;
  subtitle?: string | null;
  icon: React.ComponentType<{ className?: string }>;
  role?: string | null;
  sharingStatus?: BillSharingStatus;
  visibility?: BillVisibility;
  groupName?: string | null;
  timestamp?: string | Date;
  location?: string | null;
  extraMeta?: React.ReactNode;
  isDraft?: boolean;
  onClick: () => void;
  onDelete?: () => void;
}) {
  return (
    <SwipeableCard
      onDelete={onDelete}
      canDelete={Boolean(onDelete)}
      onClick={onClick}
      className={cn(
        'v2-swipe-row group transition-all duration-200',
        isDraft && 'border-[var(--v2-accent-border)]'
      )}
      contentClassName="p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4"
    >
      <div
        className={cn(
          'flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border transition-colors',
          isDraft
            ? 'bg-[var(--v2-accent-soft)] border-[var(--v2-accent-border)] text-[var(--v2-accent)]'
            : 'bg-[var(--v2-chip-bg)] border-[var(--v2-border)] text-[var(--v2-text-primary)]'
        )}
      >
        <Icon className="h-[18px] w-[18px]" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-sm sm:text-[15px] font-semibold tracking-tight text-[var(--v2-text-primary)]">
            {title}
          </h3>
          {amount !== undefined && (
            <MoneyDisplay
              amount={amount}
              currency={currency}
              className="v2-tabular shrink-0 text-sm sm:text-[15px] font-bold text-[var(--v2-text-primary)]"
            />
          )}
        </div>

        {subtitle ? (
          <p className="truncate text-[11px] text-[var(--v2-text-secondary)]">{subtitle}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--v2-text-muted)]">
          {role === 'owner' && (
            <GlassBadge variant="accent">
              <Crown className="h-2.5 w-2.5" />
              <span>Owner</span>
            </GlassBadge>
          )}
          {role === 'draft' && (
            <GlassBadge variant="accent">
              <Sparkles className="h-2.5 w-2.5" />
              <span>Draft</span>
            </GlassBadge>
          )}
          {role === 'participant' && <GlassBadge variant="default">Member</GlassBadge>}
          {groupName && (
            <GlassBadge variant="default">
              <Folder className="h-2.5 w-2.5 text-[var(--v2-accent)]" />
              <span className="max-w-[110px] truncate">{groupName}</span>
            </GlassBadge>
          )}
          <StatusPill sharingStatus={sharingStatus} visibility={visibility} />
          {timestamp && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="h-2.5 w-2.5 shrink-0" />
              {formatConciseRelativeTime(timestamp)}
            </span>
          )}
          {location && (
            <span className="inline-flex items-center gap-1 truncate max-w-[130px]">
              <MapPin className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{location}</span>
            </span>
          )}
          {extraMeta}
        </div>
      </div>

      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--v2-chip-bg)] text-[var(--v2-text-muted)] transition-colors group-hover:text-[var(--v2-text-primary)]">
        <ChevronRight className="h-4 w-4" />
      </div>
    </SwipeableCard>
  );
}

function V2RowSkeleton() {
  return (
    <GlassCard tier="surface" className="rounded-[22px] p-4 flex items-center gap-3.5 pointer-events-none">
      <div className="h-10 w-10 rounded-2xl bg-[var(--v2-chip-bg)] animate-pulse shrink-0" />
      <div className="flex-1 space-y-2 min-w-0">
        <div className="h-3.5 w-36 rounded-md bg-[var(--v2-chip-bg)] animate-pulse" />
        <div className="h-2.5 w-24 rounded-full bg-[var(--v2-surface-soft)] animate-pulse" />
      </div>
      <div className="h-4 w-16 rounded-md bg-[var(--v2-chip-bg)] animate-pulse shrink-0" />
    </GlassCard>
  );
}

export function V2LandingPage({
  onNewBill,
  onSelectBill,
  onSelectGroup,
  onLoadDemo,
  onOpenSettings,
}: V2LandingPageProps) {
  const {
    billHistory,
    isHistoryLoading,
    fetchHistory,
    isHydrated,
    people,
    items,
    billName,
    location,
    currency,
    currentBillId,
    lastSaved,
    globalCharges,
    dbStatus,
    deleteBill,
    resetBill,
  } = useBillStore();
  const { groups, isLoading: isGroupsLoading, fetchGroups, deleteGroup } = useGroupStore();
  const { user, signOut } = useAuthStore();
  const defaultCurrency = useAppSettingsStore((s) => s.defaultCurrency) || 'VND';
  const { data: vndRatesData } = useVndRates();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'bills' | 'groups'>('bills');
  const [tabDirection, setTabDirection] = useState(1);
  const [hasCreatedSample, setHasCreatedSample] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'bill'; id: string; name: string }
    | { type: 'group'; id: string; name: string }
    | { type: 'draft' }
    | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const userKey = user?.id ? `ledger_sample_bill_${user.id}` : 'ledger_sample_bill_guest';
    setHasCreatedSample(
      localStorage.getItem(userKey) === 'true' ||
        localStorage.getItem('ledger_sample_bill_clicked') === 'true'
    );
  }, [user]);

  useEffect(() => {
    if (isHydrated) {
      fetchHistory();
      if (user) fetchGroups();
    }
  }, [isHydrated, fetchHistory, fetchGroups, user]);

  const handleLoadDemo = () => {
    if (typeof window !== 'undefined') {
      const userKey = user?.id ? `ledger_sample_bill_${user.id}` : 'ledger_sample_bill_guest';
      localStorage.setItem(userKey, 'true');
      localStorage.setItem('ledger_sample_bill_clicked', 'true');
      setHasCreatedSample(true);
    }
    onLoadDemo?.();
  };

  const handleRefresh = async () => {
    await Promise.allSettled([
      fetchHistory(),
      user ? fetchGroups() : Promise.resolve(),
      fetchVndRates(true),
    ]);
    toast('Synced latest ledger data');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.type === 'bill') {
        await deleteBill(deleteTarget.id);
        toast('Bill deleted');
      } else if (deleteTarget.type === 'group') {
        await deleteGroup(deleteTarget.id);
        toast('Group deleted');
      } else if (deleteTarget.type === 'draft') {
        resetBill();
        toast('Draft discarded');
      }
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const switchTab = (next: 'bills' | 'groups') => {
    if (next === activeTab) return;
    setTabDirection(next === 'groups' ? 1 : -1);
    setActiveTab(next);
  };

  const hasActiveDraft =
    Boolean(user) &&
    (people.length > 0 || items.length > 0) &&
    (!currentBillId || !billHistory.some((b) => b.id === currentBillId));

  const draftTotal = useMemo(
    () => calculateBillTotals({ items, globalCharges }).totalAmount,
    [items, globalCharges]
  );

  const totalBillsCount = billHistory.length + (hasActiveDraft ? 1 : 0);

  const trackedVolume = useMemo(() => {
    const rates = vndRatesData?.rates;
    const targetCode = (defaultCurrency || 'VND').toUpperCase();
    const toTargetCurrency = (amount: number, fromCode?: string) => {
      if (!amount) return 0;
      const srcCode = (fromCode || targetCode).toUpperCase();
      if (srcCode === targetCode || !rates) return amount;
      const srcToVnd = srcCode === 'VND' ? 1 : rates[srcCode];
      const targetToVnd = targetCode === 'VND' ? 1 : rates[targetCode];
      if (!srcToVnd || !targetToVnd) return amount;
      return (amount * srcToVnd) / targetToVnd;
    };

    const billsSum = billHistory.reduce(
      (acc, b) => acc + toTargetCurrency(b.totalAmount || 0, b.currency),
      0
    );
    return billsSum + (hasActiveDraft ? toTargetCurrency(draftTotal, currency) : 0);
  }, [billHistory, hasActiveDraft, draftTotal, currency, defaultCurrency, vndRatesData]);

  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';

  const dbBadge = useMemo(() => {
    if (!dbStatus.isOnline) {
      return { label: 'Offline', dotClass: 'bg-amber-500' };
    }
    if (dbStatus.type === 'neon') {
      return { label: 'Neon DB', dotClass: 'bg-emerald-500' };
    }
    if (dbStatus.type === 'postgres') {
      return { label: 'PostgreSQL', dotClass: 'bg-sky-400' };
    }
    return {
      label: dbStatus.isFallback ? 'Fallback' : 'Local SQLite',
      dotClass: 'bg-[var(--v2-accent)]',
    };
  }, [dbStatus]);

  return (
    <div className="flex min-h-[100dvh] flex-1 flex-col lg:grid lg:grid-cols-[244px_1fr] lg:gap-7 lg:px-7 lg:py-6 max-w-[1640px] mx-auto w-full">
      {/* Desktop Frosted Glass Sidebar Rail */}
      <aside className="hidden lg:block sticky top-6 h-[calc(100vh-3rem)] z-40">
        <div className="v2-glass-elevated flex h-full w-full flex-col justify-between rounded-[30px] p-4 overflow-y-auto">
          <div className="space-y-6">
            <div className="flex items-center gap-3 p-1.5">
              <div className="v2-emblem flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                <AppLogo className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight text-[var(--v2-text-primary)] leading-none">
                  Ledger
                </p>
                <p className="mt-1 text-[10px] font-medium text-[var(--v2-text-muted)] leading-none">
                  Liquid Glass v2
                </p>
              </div>
            </div>

            <nav aria-label="Workspace Navigation" className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => switchTab('bills')}
                className={cn(
                  'v2-pressable flex h-10 items-center justify-between gap-2 rounded-2xl px-3 text-[13px] cursor-pointer',
                  activeTab === 'bills'
                    ? 'v2-dock-lens text-[var(--v2-text-primary)] font-semibold'
                    : 'text-[var(--v2-text-secondary)] font-medium hover:bg-[var(--v2-chip-bg)]'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Receipt className={cn('h-4 w-4', activeTab === 'bills' && 'text-[var(--v2-accent)]')} />
                  <span>Bills</span>
                </span>
                <span className="v2-tabular text-[11px] text-[var(--v2-text-muted)]">
                  {totalBillsCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('groups')}
                className={cn(
                  'v2-pressable flex h-10 items-center justify-between gap-2 rounded-2xl px-3 text-[13px] cursor-pointer',
                  activeTab === 'groups'
                    ? 'v2-dock-lens text-[var(--v2-text-primary)] font-semibold'
                    : 'text-[var(--v2-text-secondary)] font-medium hover:bg-[var(--v2-chip-bg)]'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Folder className={cn('h-4 w-4', activeTab === 'groups' && 'text-[var(--v2-accent)]')} />
                  <span>Groups</span>
                </span>
                <span className="v2-tabular text-[11px] text-[var(--v2-text-muted)]">
                  {groups.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsSearchModalOpen(true)}
                className="v2-pressable flex h-10 items-center justify-between gap-2 rounded-2xl px-3 text-[13px] font-medium text-[var(--v2-text-secondary)] hover:bg-[var(--v2-chip-bg)] hover:text-[var(--v2-text-primary)] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Search className="h-4 w-4" />
                  <span>Search</span>
                </span>
                <kbd className="text-[10px] font-mono text-[var(--v2-text-muted)]">⌘K</kbd>
              </button>

              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="v2-pressable flex h-10 items-center gap-2.5 rounded-2xl px-3 text-[13px] font-medium text-[var(--v2-text-secondary)] hover:bg-[var(--v2-chip-bg)] hover:text-[var(--v2-text-primary)] cursor-pointer"
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </button>
              )}
            </nav>
          </div>

          <div className="space-y-3 border-t border-[var(--v2-border)] pt-4">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[var(--v2-text-muted)]">
                <span className={cn('h-1.5 w-1.5 rounded-full', dbBadge.dotClass)} />
                {dbBadge.label}
              </span>
              <ModeToggle />
            </div>

            {user && (
              <div className="flex items-center gap-2.5 px-1">
                <div className="v2-emblem flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                  {(user.name || user.email).slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--v2-text-primary)] leading-none">
                    {user.name || user.email.split('@')[0]}
                  </p>
                  <p className="mt-1 truncate text-[10px] text-[var(--v2-text-muted)] leading-none">
                    {user.email}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 px-1">
              <UiVersionSwitcher compact />
              {user && (
                <button
                  type="button"
                  onClick={signOut}
                  className="v2-pressable inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/12 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Out</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Seamless Mobile/Tablet Scroll-Aware Header */}
        <V2ScrollTopBar
          className="lg:hidden"
          left={
            <div className="flex items-center gap-2 shrink-0">
              <div className="v2-emblem flex h-7 w-7 items-center justify-center rounded-[10px] shrink-0">
                <AppLogo className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--v2-text-primary)] leading-none">
                Ledger
              </span>
            </div>
          }
          centerTitle="Ledger"
          right={
            <>
              <UiVersionSwitcher compact />
              <ModeToggle />
              <AuthButton onOpenSettings={onOpenSettings} />
            </>
          }
        />

        <PullToRefresh onRefresh={handleRefresh} className="flex-1 flex flex-col min-h-0">
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-2 pt-2 lg:pt-1 pb-36 space-y-4 sm:space-y-5">
            {/* Large Title & Status Row */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="v2-page-title font-bold text-[var(--v2-text-primary)]">
                  <BlurText text={`Welcome back, ${firstName}`} />
                </h1>
                <p className="mt-1 flex items-center gap-2 text-xs text-[var(--v2-text-secondary)]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className={cn('h-1.5 w-1.5 rounded-full', dbBadge.dotClass)} />
                    {dbBadge.label}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {totalBillsCount} bill{totalBillsCount === 1 ? '' : 's'}
                  </span>
                  {(isHistoryLoading || isGroupsLoading) && (
                    <Loader2 className="h-3 w-3 animate-spin text-[var(--v2-accent)]" />
                  )}
                </p>
              </div>

              <a
                href="https://github.com/mudoker/ledger"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View GitHub repository"
                className="hidden sm:inline-flex v2-glass-pill v2-pressable h-9 w-9 items-center justify-center rounded-full text-[var(--v2-text-secondary)] hover:text-[var(--v2-text-primary)] shrink-0"
              >
                <Github className="h-4 w-4" />
              </a>
            </div>

            {/* Focal Prism Workspace Card */}
            <GlassSpecularCard tier="prism" className="rounded-[28px] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--v2-text-primary)]">
                    Split bills cleanly.
                  </h2>
                  <p className="text-xs sm:text-[13px] text-[var(--v2-text-secondary)] max-w-md leading-relaxed">
                    Split items, sponsors, and group bills.
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  <GlassButton
                    variant="primary"
                    size="md"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex-1 sm:flex-none h-11 px-5"
                  >
                    <Plus className="h-4 w-4" />
                    <span>New Bill</span>
                  </GlassButton>
                  <GlassButton
                    variant="glass"
                    size="md"
                    onClick={() => setIsCreateGroupModalOpen(true)}
                    className="flex-1 sm:flex-none h-11 px-4"
                  >
                    <FolderPlus className="h-4 w-4 text-[var(--v2-accent)]" />
                    <span>New Group</span>
                  </GlassButton>
                </div>
              </div>

              {!hasCreatedSample && onLoadDemo && (
                <div className="mt-4 pt-3.5 border-t border-[var(--v2-border)] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--v2-text-muted)]">
                    Try a sample BBQ bill
                  </span>
                  <GlassButton variant="ghost" size="sm" onClick={handleLoadDemo}>
                    <Sparkles className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                    <span>Try Sample</span>
                  </GlassButton>
                </div>
              )}
            </GlassSpecularCard>

            {/* Unified Metric Strip */}
            <GlassMetricStrip
              items={[
                { label: 'Bills', value: totalBillsCount, detail: hasActiveDraft ? '1 draft' : 'saved' },
                { label: 'Groups', value: groups.length, detail: 'multi-bill' },
                {
                  label: 'Tracked',
                  value: formatCurrency(trackedVolume, defaultCurrency),
                  detail: defaultCurrency,
                },
              ]}
            />

            {/* Segmented Tab Control */}
            <div className="flex items-center justify-between gap-3">
              <GlassSegmentedControl
                layoutId="v2-landing-tabs"
                value={activeTab}
                onChange={switchTab}
                className="w-full sm:w-auto sm:min-w-[260px]"
                options={[
                  { id: 'bills', label: 'Bills', badge: totalBillsCount, icon: Receipt },
                  { id: 'groups', label: 'Groups', badge: groups.length, icon: Folder },
                ]}
              />
            </div>

            {/* List Content with Direction-Aware Swap */}
            <GlassDirectionSwap activeKey={activeTab} direction={tabDirection}>
              {activeTab === 'groups' ? (
                <div className="space-y-3">
                  {groups.length === 0 ? (
                    isGroupsLoading ? (
                      <>
                        <V2RowSkeleton />
                        <V2RowSkeleton />
                      </>
                    ) : (
                      <GlassEmptyState
                        icon={Folder}
                        title="No groups yet"
                        description="Bundle trip, event, or shared bills."
                        action={
                          <GlassButton
                            variant="glass"
                            size="sm"
                            onClick={() => setIsCreateGroupModalOpen(true)}
                          >
                            <FolderPlus className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                            <span>Create Group</span>
                          </GlassButton>
                        }
                      />
                    )
                  ) : (
                    groups.map((group) => (
                      <V2LedgerRowCard
                        key={group.id}
                        title={group.name}
                        amount={group.total_amount}
                        currency={group.currency}
                        subtitle={group.description}
                        icon={Folder}
                        role={group.is_owner ? 'owner' : 'participant'}
                        sharingStatus="shared"
                        visibility={group.visibility || 'public'}
                        timestamp={group.updated_at}
                        onClick={() => onSelectGroup?.(group.id)}
                        onDelete={
                          group.is_owner
                            ? () => setDeleteTarget({ type: 'group', id: group.id, name: group.name })
                            : undefined
                        }
                      />
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {!hasActiveDraft && billHistory.length === 0 ? (
                    isHistoryLoading ? (
                      <>
                        <V2RowSkeleton />
                        <V2RowSkeleton />
                        <V2RowSkeleton />
                      </>
                    ) : (
                      <GlassEmptyState
                        icon={Receipt}
                        title="No bills yet"
                        description="Create a bill or load a sample."
                        action={
                          <GlassButton
                            variant="primary"
                            size="sm"
                            onClick={() => setIsCreateModalOpen(true)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>New Bill</span>
                          </GlassButton>
                        }
                      />
                    )
                  ) : (
                    <>
                      {hasActiveDraft && (
                        <V2LedgerRowCard
                          title={billName || 'Untitled Draft Bill'}
                          amount={draftTotal > 0 ? draftTotal : undefined}
                          currency={currency}
                          icon={Receipt}
                          isDraft
                          role="draft"
                          timestamp={lastSaved || undefined}
                          location={location}
                          extraMeta={
                            <span className="v2-tabular text-[10px] font-medium">
                              {items.length} items · {people.length} people
                            </span>
                          }
                          onClick={() => onSelectBill('current')}
                          onDelete={() => setDeleteTarget({ type: 'draft' })}
                        />
                      )}
                      {billHistory.map((bill) => (
                        <V2LedgerRowCard
                          key={bill.id}
                          title={bill.name || `Bill ${bill.id.slice(0, 8)}`}
                          amount={bill.totalAmount}
                          currency={bill.currency}
                          icon={Receipt}
                          role={bill.role}
                          sharingStatus={bill.sharingStatus || 'local'}
                          visibility={bill.visibility || 'local'}
                          groupName={bill.group_name}
                          timestamp={bill.updated_at}
                          location={bill.location}
                          onClick={() => onSelectBill(bill.id)}
                          onDelete={() =>
                            setDeleteTarget({
                              type: 'bill',
                              id: bill.id,
                              name: bill.name || `Bill ${bill.id.slice(0, 8)}`,
                            })
                          }
                        />
                      ))}
                    </>
                  )}
                </div>
              )}
            </GlassDirectionSwap>
          </div>
        </PullToRefresh>
      </div>

      {/* Floating Frosted Glass Search Pill Dock (Mobile & Tablet) */}
      <div
        aria-hidden="true"
        className="v2-bottom-fade lg:hidden pointer-events-none fixed bottom-0 left-0 right-0 z-40 h-24 [html[data-keyboard-open='true']_&]:hidden"
      />
      <div className="lg:hidden fixed bottom-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] left-4 right-4 z-50 mx-auto max-w-md [html[data-keyboard-open='true']_&]:hidden">
        <button
          type="button"
          onClick={() => setIsSearchModalOpen(true)}
          aria-label="Search bills, groups and items"
          className="v2-glass-dock v2-pressable flex h-12 w-full items-center justify-between gap-3 rounded-full px-2.5 cursor-pointer"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="v2-btn-amber flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
              <Search className="h-3.5 w-3.5" />
            </span>
            <span className="truncate text-xs font-medium text-[var(--v2-text-secondary)]">
              Search bills, groups &amp; items...
            </span>
          </span>
          <kbd className="v2-glass-pill inline-flex h-7 items-center px-2.5 rounded-full text-[10px] font-mono text-[var(--v2-text-muted)] shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Modals */}
      <CreateBillModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
        onSubmit={onNewBill}
      />

      <CreateGroupModal
        open={isCreateGroupModalOpen}
        onOpenChange={setIsCreateGroupModalOpen}
        onCreated={(g) => onSelectGroup?.(g.id)}
      />

      <FuzzySearchModal
        open={isSearchModalOpen}
        onOpenChange={setIsSearchModalOpen}
        onSelectBill={onSelectBill}
        onSelectGroup={(gid) => onSelectGroup?.(gid)}
      />

      <DeleteConfirmationModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget?.type === 'draft'
            ? 'Discard Draft Bill?'
            : deleteTarget?.type === 'group'
            ? 'Delete Group?'
            : 'Delete Bill?'
        }
        itemName={
          deleteTarget?.type === 'draft' ? billName || 'Untitled Draft Bill' : deleteTarget?.name
        }
        description={
          deleteTarget?.type === 'draft'
            ? 'Unsaved draft changes will be cleared.'
            : deleteTarget?.type === 'group'
            ? `Delete "${deleteTarget?.name}"?`
            : `Delete "${deleteTarget?.name || 'this bill'}"? This cannot be undone.`
        }
        warningNotice={
          deleteTarget?.type === 'group'
            ? 'Linked bills stay as standalone bills.'
            : undefined
        }
        confirmText={deleteTarget?.type === 'draft' ? 'Discard Draft' : 'Delete'}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
