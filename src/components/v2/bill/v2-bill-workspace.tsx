'use client';

import {
  ArrowLeft,
  CreditCard,
  Eye,
  MapPin,
  Receipt,
  Settings,
  Users,
} from 'lucide-react';
import { AppLogo } from '@/components/shared/app-logo';
import { AuthButton } from '@/components/layout/auth-button';
import { ModeToggle } from '@/components/layout/mode-toggle';
import { ShareButton } from '@/components/layout/share-button';
import { UiVersionSwitcher } from '@/components/shared/ui-version-switcher';
import { ResizableSplit } from '@/components/layout/resizable-split';
import { DiscrepancyBanner } from '@/components/shared/discrepancy-banner';
import { PullToRefresh } from '@/components/shared/pull-to-refresh';
import { CreateBillModal, type CreateBillFormData } from '@/components/shared/create-bill-modal';
import { PeopleSection } from '@/components/people/people-section';
import { ItemsSection } from '@/components/items/items-section';
import { SummarySection } from '@/components/summary/summary-section';
import { BillConfiguration } from '@/components/summary/bill-configuration';
import { V2FloatingDock } from '@/components/v2/shell/v2-shell';
import { GlassBadge, GlassButton, GlassSegmentedControl } from '@/components/v2/ui/glass-primitives';

export interface V2BillWorkspaceProps {
  view: 'editor' | 'summary' | 'settings';
  setView: (v: 'editor' | 'summary' | 'settings') => void;
  mobileTab: 'people' | 'items' | 'summary' | 'settings';
  setMobileTab: (tab: 'people' | 'items' | 'summary' | 'settings') => void;
  billName: string;
  location: string;
  currentBillId: string | null;
  peopleCount: number;
  itemsCount: number;
  isReadOnly: boolean;
  hasUser: boolean;
  returnToGroupId: string | null;
  isReadOnlyModalOpen: boolean;
  setIsReadOnlyModalOpen: (open: boolean) => void;
  onBack: () => void;
  onRefresh: () => Promise<void>;
  onOpenSettings: () => void;
  onStartNewBill: (data?: CreateBillFormData) => void;
}

export function V2BillWorkspace({
  view,
  setView,
  mobileTab,
  setMobileTab,
  billName,
  location,
  currentBillId,
  peopleCount,
  itemsCount,
  isReadOnly,
  hasUser,
  returnToGroupId,
  isReadOnlyModalOpen,
  setIsReadOnlyModalOpen,
  onBack,
  onRefresh,
  onOpenSettings,
  onStartNewBill,
}: V2BillWorkspaceProps) {
  return (
    <div className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden">
      {isReadOnly && (
        <div className="v2-glass-elevated flex-none border-b border-[var(--v2-accent-border)] px-3 sm:px-5 py-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs z-30">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="h-3.5 w-3.5 text-[var(--v2-accent)] shrink-0" />
            <span className="truncate font-semibold text-[var(--v2-text-primary)]">
              {hasUser ? 'Read-Only — Only the owner can edit.' : 'Shared Bill (Read-Only).'}
            </span>
          </div>
          <GlassButton
            variant="primary"
            size="sm"
            onClick={() => setIsReadOnlyModalOpen(true)}
            className="h-7 px-3 text-[10px] shrink-0"
          >
            New Bill
          </GlassButton>
        </div>
      )}

      <CreateBillModal
        open={isReadOnlyModalOpen}
        onOpenChange={setIsReadOnlyModalOpen}
        onSubmit={onStartNewBill}
      />

      {/* Safe-area-aware Executive Header */}
      <div className="flex-none px-3 sm:px-6 lg:px-8 pt-[calc(env(safe-area-inset-top,0px)+0.7rem)] pb-2 sm:pb-3 w-full max-w-[1640px] mx-auto">
        <header className="v2-glass-elevated rounded-[22px] px-2.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label={returnToGroupId ? 'Back to Group' : 'Back to Bills'}
              title={returnToGroupId ? 'Back to Group' : 'Back to Bills'}
              className="v2-glass-pill v2-pressable v2-touch-target flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full text-[var(--v2-text-primary)] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="hidden xs:flex v2-emblem h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl">
              <AppLogo className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1
                  className="truncate text-sm sm:text-base font-bold tracking-tight text-[var(--v2-text-primary)]"
                  title={billName || 'Untitled Bill'}
                >
                  {billName || 'Untitled Bill'}
                </h1>
                <GlassBadge variant="default" className="hidden lg:inline-flex text-[9px]">
                  {currentBillId ? currentBillId.slice(0, 8).toUpperCase() : 'LIVE'}
                </GlassBadge>
              </div>
              {location && (
                <p className="flex items-center gap-1 truncate text-[10px] sm:text-[11px] text-[var(--v2-text-muted)]">
                  <MapPin className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">{location}</span>
                </p>
              )}
            </div>
          </div>

          {/* Desktop Center Switcher */}
          <div className="hidden md:flex shrink-0">
            <GlassSegmentedControl
              layoutId="v2-bill-desktop-tabs"
              value={view}
              onChange={(next) => {
                setView(next);
                if (next === 'editor') {
                  if (mobileTab !== 'people' && mobileTab !== 'items') setMobileTab('items');
                } else {
                  setMobileTab(next);
                }
              }}
              options={[
                { id: 'editor', label: 'Editor', icon: Receipt },
                { id: 'summary', label: 'Summary', icon: CreditCard },
                { id: 'settings', label: 'Settings', icon: Settings },
              ]}
            />
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <ShareButton />
            <UiVersionSwitcher compact className="hidden sm:inline-flex" />
            <ModeToggle />
            <AuthButton onOpenSettings={onOpenSettings} />
          </div>
        </header>
      </div>

      <DiscrepancyBanner />

      {/* Main Workspace Stage */}
      <main className="v2-workspace-scope relative flex flex-1 flex-col min-h-0 overflow-hidden w-full max-w-[1640px] mx-auto px-2 sm:px-6 lg:px-8">
        <PullToRefresh onRefresh={onRefresh} className="flex flex-1 flex-col min-h-0">
          {/* Desktop Layout */}
          <div className="hidden md:flex flex-1 min-h-0 h-full overflow-hidden pb-3">
            {view === 'editor' && (
              <ResizableSplit
                left={<PeopleSection />}
                right={<ItemsSection />}
                defaultLeftPercent={36}
                minLeftPercent={24}
                maxLeftPercent={50}
              />
            )}
            {view === 'summary' && (
              <div className="mx-auto flex h-full w-full max-w-5xl xl:max-w-6xl flex-col min-h-0 overflow-hidden">
                <SummarySection />
              </div>
            )}
            {view === 'settings' && (
              <div className="mx-auto flex h-full w-full max-w-4xl flex-col min-h-0 overflow-hidden">
                <BillConfiguration />
              </div>
            )}
          </div>

          {/* Mobile Tab Layout (extra bottom padding for floating dock) */}
          <div className="md:hidden keyboard-workspace-pad flex flex-1 flex-col min-h-0 overflow-hidden pb-[calc(env(safe-area-inset-bottom,0px)+5.2rem)]">
            {mobileTab === 'people' && (
              <div className="flex flex-1 flex-col min-h-0 h-full overflow-hidden">
                <PeopleSection />
              </div>
            )}
            {mobileTab === 'items' && (
              <div className="flex flex-1 flex-col min-h-0 h-full overflow-hidden">
                <ItemsSection />
              </div>
            )}
            {mobileTab === 'summary' && (
              <div className="flex flex-1 flex-col min-h-0 h-full overflow-hidden">
                <SummarySection />
              </div>
            )}
            {mobileTab === 'settings' && (
              <div className="flex flex-1 flex-col min-h-0 h-full overflow-hidden">
                <BillConfiguration />
              </div>
            )}
          </div>
        </PullToRefresh>
      </main>

      {/* Mobile Floating Dock */}
      <V2FloatingDock
        layoutId="v2-bill-dock"
        activeId={mobileTab}
        desktopHidden
        items={[
          {
            id: 'people',
            label: 'People',
            icon: Users,
            badge: peopleCount,
            onClick: () => {
              setMobileTab('people');
              setView('editor');
            },
          },
          {
            id: 'items',
            label: 'Items',
            icon: Receipt,
            badge: itemsCount,
            onClick: () => {
              setMobileTab('items');
              setView('editor');
            },
          },
          {
            id: 'summary',
            label: 'Summary',
            icon: CreditCard,
            onClick: () => {
              setMobileTab('summary');
              setView('summary');
            },
          },
          {
            id: 'settings',
            label: 'Settings',
            icon: Settings,
            onClick: () => {
              setMobileTab('settings');
              setView('settings');
            },
          },
        ]}
      />
    </div>
  );
}
