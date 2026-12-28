'use client';

import { useState, useEffect } from 'react';
import { ItemsSection } from "@/components/items/items-section";
import { PeopleSection } from "@/components/people/people-section";
import { SummarySection } from "@/components/summary/summary-section";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { Users, Receipt, CreditCard, ArrowLeft, MapPin, Github, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useBillStore } from "@/store/useBillStore";
import { deserializeState } from "@/lib/share";
import { Eye } from "lucide-react";
import { LandingPage } from "@/components/layout/landing-page";
import { BillConfiguration } from "@/components/summary/bill-configuration";
import { DiscrepancyBanner } from "@/components/shared/discrepancy-banner";
import { AppLogo } from "@/components/shared/app-logo";
import { LoadingScreen } from "@/components/shared/loading-screen";
import dynamic from 'next/dynamic';
import { CreateBillModal, type CreateBillFormData } from "@/components/shared/create-bill-modal";
import { ResizableSplit } from "@/components/layout/resizable-split";
import { AuthButton } from "@/components/layout/auth-button";
import { ShareButton } from "@/components/layout/share-button";
import { LoginGateScreen } from "@/components/layout/login-gate-screen";
import { syncManager } from "@/lib/local-db/sync-manager";
import { useAuthStore } from "@/store/useAuthStore";
import { useGroupStore } from "@/store/useGroupStore";
import { BottomSearchBar } from "@/components/shared/bottom-search-bar";
import { FuzzySearchModal } from "@/components/shared/fuzzy-search-modal";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/layout/bottom-nav";
import { PullToRefresh } from "@/components/shared/pull-to-refresh";
import { fetchVndRates } from "@/lib/currency";
import { useAppSettingsStore, type UiVersion } from "@/store/useAppSettingsStore";
import { UiVersionSwitcher } from "@/components/shared/ui-version-switcher";
import { V2Shell } from "@/components/v2/shell/v2-shell";
import { V2LoginGate } from "@/components/v2/auth/v2-login-gate";
import { V2LandingPage } from "@/components/v2/landing/v2-landing-page";
import { V2BillWorkspace } from "@/components/v2/bill/v2-bill-workspace";
import { V2GroupOverview } from "@/components/v2/group/v2-group-overview";
import { V2AppSettingsPage } from "@/components/v2/settings/v2-app-settings-page";
import { V2AccessDeniedPage, V2UnavailableBillPage } from "@/components/v2/shared/v2-status-pages";

const GroupOverview = dynamic(
  () => import("@/components/groups/group-overview").then((m) => m.GroupOverview),
  { ssr: false, loading: () => <LoadingScreen message="Loading group..." /> }
);
const AppSettingsPage = dynamic(
  () => import("@/components/settings/app-settings-page").then((m) => m.AppSettingsPage),
  { ssr: false, loading: () => <LoadingScreen message="Loading settings..." /> }
);
const UnavailableBillPage = dynamic(
  () => import("@/components/shared/unavailable-bill-page").then((m) => m.UnavailableBillPage),
  { ssr: false }
);
const AccessDeniedPage = dynamic(
  () => import("@/components/shared/access-denied-page").then((m) => m.AccessDeniedPage),
  { ssr: false }
);

function App({ initialUiVersion }: { initialUiVersion?: UiVersion } = {}) {
  const uiVersion = useAppSettingsStore((state) => state.uiVersion);
  const setUiVersion = useAppSettingsStore((state) => state.setUiVersion);

  useEffect(() => {
    if (initialUiVersion) {
      setUiVersion(initialUiVersion);
    }
  }, [initialUiVersion, setUiVersion]);

  const isV2 = uiVersion === 'v2';

  const [view, setView] = useState<'landing' | 'editor' | 'summary' | 'settings' | 'group' | 'app-settings' | 'not-found' | 'access-denied'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('id') || params.get('v') || params.get('e')) {
        return 'editor';
      }
      if (params.get('groupId')) {
        return 'group';
      }
    }
    return 'landing';
  });
  const [requestedBillId, setRequestedBillId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'people' | 'items' | 'summary' | 'settings'>('items');
  const [isReadOnlyModalOpen, setIsReadOnlyModalOpen] = useState(false);
  const [isGroupSearchOpen, setIsGroupSearchOpen] = useState(false);
  const [returnToGroupId, setReturnToGroupId] = useState<string | null>(null);
  const [notFoundError, setNotFoundError] = useState<string>('');
  const { user, isInitialized: isAuthInitialized, fetchUser, signOut } = useAuthStore();
  const { currentGroup, fetchGroup } = useGroupStore();
  const {
    isReadOnly,
    isHydrated,
    loadState,
    saveToDb,
    saveToLocal,
    fetchBill,
    people,
    items,
    globalCharges,
    hostId,
    currentBillId,
    resetBill,
    loadSeedData,
    fetchHistory,
    setHostId,
    addGlobalCharge,
    updateGlobalCharge,
    removeGlobalCharge,
    billName,
    location,
    setBillName,
    setLocation,
    updatePerson,
    qrCode,
    setQrCode,
    setCurrency
  } = useBillStore();

  // Fetch current user and initialize sync manager on mount
  useEffect(() => {
    fetchUser();
    syncManager.init();
  }, [fetchUser]);

  // Handle URL parameters (Legacy v/e and New id, share mode)
  useEffect(() => {
    if (!isHydrated) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const groupId = params.get('groupId');
    const viewData = params.get('v');
    const editData = params.get('e');
    const token = params.get('token') || params.get('shareToken');
    const isShare = params.get('share') === '1' || params.get('share') === 'true' || Boolean(viewData) || Boolean(token);

    if (id && groupId) {
      setView('editor');
      setReturnToGroupId(groupId);
      fetchGroup(groupId);
      fetchBill(id, isShare, token).catch((err) => {
        console.error("Fetch bill error:", err);
        setRequestedBillId(id);
        if (err?.status === 403 || err?.isForbidden) {
          setView('access-denied');
        } else {
          setNotFoundError(err.message || 'Shared bill is unavailable');
          setView('not-found');
        }
      });
    } else if (groupId) {
      fetchGroup(groupId).then((g) => {
        if (g) setView('group');
      });
    } else if (id || viewData || editData) {
      if (id) {
        setView('editor');
        setReturnToGroupId(null);
        useGroupStore.getState().clearCurrentGroup();
        fetchBill(id, isShare, token).catch((err) => {
          console.error("Fetch bill error:", err);
          setRequestedBillId(id);
          if (err?.status === 403 || err?.isForbidden) {
            setView('access-denied');
          } else {
            setNotFoundError(err.message || 'Shared bill is unavailable');
            setView('not-found');
          }
        });
      } else if (viewData || editData) {
        const state = deserializeState(viewData || editData || '');
        if (state) {
          loadState(state, !!viewData);
        }
      }
    }
  }, [isHydrated, loadState, fetchBill, fetchGroup]);

  // Auto-save logic
  const billGroupId = useBillStore((state) => state.groupId);
  const billCurrency = useBillStore((state) => state.currency);

  // 1. Local-first write: Immediately persist local changes to IndexedDB
  useEffect(() => {
    if (!isHydrated || isReadOnly) return;
    if (view !== 'editor' && view !== 'summary' && view !== 'settings') return;
    if (people.length === 0 && items.length === 0) return;

    const storageMode = useAppSettingsStore.getState().storageMode;
    if (storageMode !== 'cloud') {
      const timer = setTimeout(() => {
        saveToLocal().catch(() => {});
      }, 150); // Fast local write so localDb is always authoritative first
      return () => clearTimeout(timer);
    }
  }, [people, items, globalCharges, hostId, billName, location, billCurrency, billGroupId, isHydrated, isReadOnly, saveToLocal]);

  // 2. Cloud synchronization: Debounced auto-sync to cloud in hybrid/cloud mode
  useEffect(() => {
    if (!isHydrated || isReadOnly) return;
    if (view !== 'editor' && view !== 'summary' && view !== 'settings') return;
    if (people.length === 0 && items.length === 0) return;

    const timer = setTimeout(() => {
      saveToDb();
    }, 1000); // 1 second debounced auto-sync to cloud

    return () => clearTimeout(timer);
  }, [people, items, globalCharges, hostId, billName, location, billCurrency, billGroupId, isHydrated, isReadOnly, saveToDb]);

  // Lock body/window scrolling when viewing/editing a bill (bill details page)
  // Ensures the outer page is 100% static, and only the active tab subpage scrolls
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isScrollablePage =
      view === 'landing' ||
      view === 'group' ||
      view === 'app-settings' ||
      view === 'not-found' ||
      view === 'access-denied';

    if (isScrollablePage) {
      document.documentElement.classList.remove('fixed-app');
      document.body.classList.remove('fixed-app');
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    } else {
      document.documentElement.classList.add('fixed-app');
      document.body.classList.add('fixed-app');
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = '';
    }
    return () => {
      document.documentElement.classList.remove('fixed-app');
      document.body.classList.remove('fixed-app');
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [view]);

  // Stacked navigation back handler:
  // If the bill was opened from a group (outer -> group -> bill), going back returns to that group view.
  // Otherwise, it returns to the landing page (outer).
  const handleBackFromEditor = async () => {
    // 1. Transition view immediately for 0-latency UI feedback
    if (returnToGroupId) {
      const targetGroupId = returnToGroupId;
      setReturnToGroupId(null);
      const url = new URL(window.location.href);
      url.searchParams.delete('id');
      url.searchParams.set('groupId', targetGroupId);
      window.history.pushState({}, '', url.toString());
      setView('group');

      // 2. Ensure local persistence completes before re-aggregating group & history
      if (!isReadOnly && (people.length > 0 || items.length > 0)) {
        await saveToDb().catch(() => {});
      }
      fetchGroup(targetGroupId).catch(() => {});
      useGroupStore.getState().fetchGroups().catch(() => {});
      fetchHistory().catch(() => {});
    } else {
      await handleBackToLanding(false);
    }
  };

  const handleOpenSettings = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'app-settings');
      window.history.pushState({ view: 'app-settings' }, '', url.toString());
    }
    setView('app-settings');
  };

  const handleCloseSettings = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('view');
      window.history.pushState({}, '', url.toString());
    }
    setView('landing');
  };

  // Instantaneous back navigation with reliable background synchronization
  const handleBackToLanding = async (alreadySaved: boolean = false) => {
    // 1. Instantly switch view for 0-latency UI feedback
    setView('landing');
    setReturnToGroupId(null);

    // 2. Clear URL params without reload
    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.pushState({}, '', cleanUrl);

    // 3. Save locally first so fetchHistory / fetchGroups read the freshest local snapshot
    if (!alreadySaved && !isReadOnly && (people.length > 0 || items.length > 0)) {
      await saveToDb().catch(() => {});
    }
    fetchHistory().catch(() => {});
    await useGroupStore.getState().fetchGroups().catch(() => {});
    useGroupStore.getState().clearCurrentGroup();
  };

  const handleRefreshActiveBill = async () => {
    if (currentBillId) {
      await Promise.allSettled([
        fetchBill(currentBillId),
        fetchVndRates(true),
      ]);
    }
  };

  // Support native browser and mobile back/forward gestures
  useEffect(() => {
    const handlePopState = async () => {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id');
      const groupId = params.get('groupId');
      const token = params.get('token') || params.get('shareToken');
      const isShare = params.get('share') === '1' || params.get('share') === 'true' || Boolean(token);
      const viewParam = params.get('view');

      if (viewParam === 'app-settings') {
        setView('app-settings');
        return;
      }

      if (id) {
        if (groupId) {
          setReturnToGroupId(groupId);
          fetchGroup(groupId);
        } else {
          setReturnToGroupId(null);
          useGroupStore.getState().clearCurrentGroup();
        }
        setView('editor');
        fetchBill(id, isShare, token).catch((err) => {
          setRequestedBillId(id);
          if (err?.status === 403 || err?.isForbidden) {
            setView('access-denied');
          } else {
            setNotFoundError(err?.message || 'Shared bill is unavailable');
            setView('not-found');
          }
        });
      } else if (groupId) {
        setView('group');
        setReturnToGroupId(null);
        const billState = useBillStore.getState();
        if (!billState.isReadOnly && (billState.people.length > 0 || billState.items.length > 0)) {
          await billState.saveToDb().catch(() => {});
        }
        fetchGroup(groupId).then((g) => {
          if (!g) setView('landing');
        });
        useGroupStore.getState().fetchGroups().catch(() => {});
        fetchHistory().catch(() => {});
      } else {
        setView('landing');
        setReturnToGroupId(null);
        useGroupStore.getState().clearCurrentGroup();
        const billState = useBillStore.getState();
        if (!billState.isReadOnly && (billState.people.length > 0 || billState.items.length > 0)) {
          await billState.saveToDb().catch(() => {});
        }
        fetchHistory().catch(() => {});
        useGroupStore.getState().fetchGroups().catch(() => {});
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [fetchBill, fetchGroup]);

  // Global keyboard shortcuts for rapid navigation and search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K or Ctrl+K: Toggle Search
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGroupSearchOpen((prev) => !prev);
        return;
      }

      // Escape: Close search, modals, or return from settings
      if (e.key === 'Escape') {
        if (isGroupSearchOpen) {
          setIsGroupSearchOpen(false);
          return;
        }
        if (isReadOnlyModalOpen) {
          setIsReadOnlyModalOpen(false);
          return;
        }
        if (view === 'app-settings') {
          handleCloseSettings();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGroupSearchOpen, isReadOnlyModalOpen, view]);

  const handleStartNewBill = async (data?: CreateBillFormData) => {
    resetBill();
    if (data?.currency) {
      setCurrency(data.currency);
    }
    const cleanName = data?.name?.trim() || 'New Bill';
    setBillName(cleanName);
    if (data?.location?.trim()) {
      setLocation(data.location.trim());
    }

    const isFromGroup = view === 'group' && Boolean(currentGroup?.id);
    const targetGroupId = isFromGroup ? currentGroup!.id : (data?.groupId || null);
    if (isFromGroup) {
      setReturnToGroupId(currentGroup!.id);
    } else {
      setReturnToGroupId(null);
      useGroupStore.getState().clearCurrentGroup();
    }

    const customHostName = data?.hostName?.trim();
    const hostName = customHostName || user?.name || (user?.email ? user.email.split('@')[0] : 'Me');
    const hostId = crypto.randomUUID();
    const newBillId = crypto.randomUUID();

    const matchedGroup = targetGroupId ? useGroupStore.getState().groups.find(g => g.id === targetGroupId) : null;
    const groupParticipants: any[] = (data as any)?.selectedMembers !== undefined
      ? (data as any).selectedMembers
      : ((matchedGroup as any)?.participants || (currentGroup?.id === targetGroupId ? (currentGroup as any)?.participants : []) || []);

    const matchedHostFromGroup = groupParticipants.find((gp) =>
      customHostName
        ? gp.name.trim().toLowerCase() === customHostName.toLowerCase()
        : (gp.email && user?.email && gp.email.toLowerCase() === user.email.toLowerCase()) ||
          gp.name.trim().toLowerCase() === hostName.trim().toLowerCase()
    );

    const inheritedPeople = [
      {
        id: hostId,
        name: matchedHostFromGroup ? matchedHostFromGroup.name : hostName,
        sponsorAmount: 0,
        paidAmount: 0,
        userId: matchedHostFromGroup ? (matchedHostFromGroup.userId || null) : (customHostName ? null : (user?.id || null)),
        email: matchedHostFromGroup ? (matchedHostFromGroup.email || null) : (customHostName ? null : (user?.email || null)),
      },
    ];

    for (const gp of groupParticipants) {
      const isHost = matchedHostFromGroup
        ? gp.id === matchedHostFromGroup.id || gp.name.trim().toLowerCase() === matchedHostFromGroup.name.trim().toLowerCase()
        : gp.name.trim().toLowerCase() === hostName.trim().toLowerCase();
      if (!isHost) {
        inheritedPeople.push({
          id: crypto.randomUUID(),
          name: gp.name,
          sponsorAmount: 0,
          paidAmount: 0,
          userId: gp.userId || null,
          email: gp.email || null,
        });
      }
    }

    // Guarantee invariant: Bill.participants ⊆ Group.participants
    if (targetGroupId) {
      for (const p of inheritedPeople) {
        useGroupStore.getState().addGroupParticipant(targetGroupId, p.name, p.email || null).catch(() => {});
      }
    }

    useBillStore.setState({
      currentBillId: newBillId,
      groupId: targetGroupId || null,
      groupName: matchedGroup?.name || null,
      people: inheritedPeople,
      hostId: hostId,
    });

    useBillStore.getState().setHydrated(true);

    const url = new URL(window.location.href);
    url.searchParams.set('id', newBillId);
    if (isFromGroup && targetGroupId) {
      url.searchParams.set('groupId', targetGroupId);
    } else {
      url.searchParams.delete('groupId');
    }
    window.history.pushState({}, '', url.toString());

    setView('editor');

    // Immediately persist to database so the link between bill and group is stored at creation time
    try {
      await useBillStore.getState().saveToDb();
      if (targetGroupId) {
        await useGroupStore.getState().fetchGroup(targetGroupId);
        useGroupStore.getState().fetchGroups();
      }
    } catch (e) {
      console.error('Error saving new bill:', e);
    }
  };

  const handleSelectBill = async (id: string | 'current') => {
    if (id === 'current') {
      if (!user) return;
      setView('editor');
      return;
    }
    const isFromGroup = view === 'group' && Boolean(currentGroup?.id);
    const navGroupId = isFromGroup ? currentGroup!.id : null;
    setReturnToGroupId(navGroupId);
    if (!isFromGroup) {
      useGroupStore.getState().clearCurrentGroup();
    }
    const url = new URL(window.location.href);
    if (navGroupId) {
      url.searchParams.set('groupId', navGroupId);
    } else {
      url.searchParams.delete('groupId');
    }
    url.searchParams.set('id', id);
    window.history.pushState({}, '', url.toString());

    // Clear previous bill state to avoid briefly flashing the wrong bill
    useBillStore.setState({
      currentBillId: id,
      billName: '',
      people: [],
      items: [],
      globalCharges: [],
      isReadOnly: false,
    });
    setView('editor');

    try {
      await fetchBill(id);
    } catch (err: any) {
      console.error("Fetch bill error:", err);
      setRequestedBillId(id);
      if (err?.status === 403 || err?.isForbidden) {
        setView('access-denied');
      } else {
        setNotFoundError(err?.message || 'Shared bill is unavailable');
        setView('not-found');
      }
    }
  };

  const handleSelectGroup = (groupId: string) => {
    setReturnToGroupId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('id');
    url.searchParams.set('groupId', groupId);
    window.history.pushState({}, '', url.toString());
    setView('group');
    fetchGroup(groupId).then((g) => {
      if (!g) {
        setView('landing');
        url.searchParams.delete('groupId');
        window.history.replaceState({}, '', url.toString());
      }
    });
  };

  if (!isHydrated || !isAuthInitialized) {
    return <LoadingScreen message="Resuming session..." />;
  }

  // Mandatory Authentication Gate (Online & Offline)
  if (!user) {
    if (isV2) {
      return (
        <TooltipProvider delayDuration={100} skipDelayDuration={0}>
          <V2Shell view="auth">
            <V2LoginGate />
          </V2Shell>
        </TooltipProvider>
      );
    }
    return (
      <TooltipProvider delayDuration={100} skipDelayDuration={0}>
        <LoginGateScreen />
      </TooltipProvider>
    );
  }

  // Dedicated 404 Unavailable Shared Bill View
  if (view === 'not-found') {
    if (isV2) {
      return (
        <TooltipProvider delayDuration={100} skipDelayDuration={0}>
          <V2Shell view="status">
            <V2UnavailableBillPage
              message={notFoundError}
              onGoHome={() => handleBackToLanding(true)}
            />
          </V2Shell>
        </TooltipProvider>
      );
    }
    return (
      <TooltipProvider delayDuration={100} skipDelayDuration={0}>
        <UnavailableBillPage
          message={notFoundError}
          onGoHome={() => handleBackToLanding(true)}
        />
      </TooltipProvider>
    );
  }

  // Access Denied / Blocked View with Request Access Push Notification
  if (view === 'access-denied') {
    if (isV2) {
      return (
        <TooltipProvider delayDuration={100} skipDelayDuration={0}>
          <V2Shell view="status">
            <V2AccessDeniedPage
              billId={requestedBillId || currentBillId || undefined}
              billName={billName || undefined}
              onBackToHome={() => handleBackToLanding(true)}
            />
          </V2Shell>
        </TooltipProvider>
      );
    }
    return (
      <TooltipProvider delayDuration={100} skipDelayDuration={0}>
        <AccessDeniedPage
          billId={requestedBillId || currentBillId || undefined}
          billName={billName || undefined}
          onBackToHome={() => handleBackToLanding(true)}
        />
      </TooltipProvider>
    );
  }

  // App Settings View
  if (view === 'app-settings') {
    if (isV2) {
      return (
        <TooltipProvider delayDuration={100} skipDelayDuration={0}>
          <V2Shell view="app-settings">
            <V2AppSettingsPage onBack={handleCloseSettings} />
          </V2Shell>
        </TooltipProvider>
      );
    }
    return (
      <TooltipProvider delayDuration={100} skipDelayDuration={0}>
        <AppSettingsPage onBack={handleCloseSettings} />
      </TooltipProvider>
    );
  }

  // Liquid Glass v2 UI Shell
  if (isV2) {
    const v2Backdrop =
      view === 'group'
        ? 'group'
        : view === 'summary'
        ? 'summary'
        : view === 'settings'
        ? 'settings'
        : view === 'editor'
        ? 'editor'
        : 'landing';

    return (
      <TooltipProvider delayDuration={100} skipDelayDuration={0}>
        <V2Shell view={v2Backdrop}>
          {view === 'landing' ? (
            <V2LandingPage
              onNewBill={handleStartNewBill}
              onSelectBill={handleSelectBill}
              onSelectGroup={handleSelectGroup}
              onOpenSettings={handleOpenSettings}
              onLoadDemo={() => {
                loadSeedData();
                setView('editor');
              }}
            />
          ) : view === 'group' ? (
            currentGroup ? (
              <>
                <V2GroupOverview
                  group={currentGroup}
                  onBack={handleBackToLanding}
                  onSelectBill={handleSelectBill}
                  onNewBill={handleStartNewBill}
                />
                <FuzzySearchModal
                  open={isGroupSearchOpen}
                  onOpenChange={setIsGroupSearchOpen}
                  onSelectBill={handleSelectBill}
                  onSelectGroup={handleSelectGroup}
                />
              </>
            ) : (
              <LoadingScreen message="Loading group..." />
            )
          ) : (
            <V2BillWorkspace
              view={view === 'summary' ? 'summary' : view === 'settings' ? 'settings' : 'editor'}
              setView={setView}
              mobileTab={mobileTab}
              setMobileTab={setMobileTab}
              billName={billName}
              location={location}
              currentBillId={currentBillId}
              peopleCount={people.length}
              itemsCount={items.length}
              isReadOnly={isReadOnly}
              hasUser={Boolean(user)}
              returnToGroupId={returnToGroupId}
              isReadOnlyModalOpen={isReadOnlyModalOpen}
              setIsReadOnlyModalOpen={setIsReadOnlyModalOpen}
              onBack={handleBackFromEditor}
              onRefresh={handleRefreshActiveBill}
              onOpenSettings={handleOpenSettings}
              onStartNewBill={handleStartNewBill}
            />
          )}
        </V2Shell>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider delayDuration={100} skipDelayDuration={0}>
        <div className={cn(
        "bg-background font-sans text-foreground antialiased selection:bg-foreground/20 flex flex-col items-stretch",
        view === 'landing' || view === 'group' ? "min-h-[100dvh] overflow-y-auto overflow-x-hidden" : "h-[100dvh] max-h-[100dvh] overflow-hidden fixed inset-0"
      )}>

        {view === 'landing' ? (
          <>
            <div className="flex-none px-4 sm:px-6 md:px-8 lg:px-10 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:pt-6 w-full max-w-[94%] 2xl:max-w-[2000px] mx-auto">
              <header className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="p-2 bg-foreground rounded-xl shadow-lg shadow-black/10">
                    <AppLogo className="w-5 h-5 sm:w-6 sm:h-6 text-background" />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    Ledger
                  </h1>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <a
                    href="https://github.com/mudoker/ledger"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View GitHub repository"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 h-9 rounded-xl border-foreground/10 hover:bg-foreground/5 font-bold transition-all text-xs"
                    >
                      <Github className="w-4 h-4" />
                      <span className="hidden sm:inline">GitHub</span>
                    </Button>
                  </a>
                  <UiVersionSwitcher variant="v1" compact />
                  <AuthButton onOpenSettings={handleOpenSettings} />
                  <ModeToggle />
                </div>
              </header>
            </div>
            <LandingPage
              onNewBill={handleStartNewBill}
              onSelectBill={handleSelectBill}
              onSelectGroup={handleSelectGroup}
              onOpenSettings={handleOpenSettings}
              onLoadDemo={() => {
                loadSeedData();
                setView('editor');
              }}
            />
          </>
        ) : view === 'group' ? (
          currentGroup ? (
            <>
              <GroupOverview
                group={currentGroup}
                onBack={handleBackToLanding}
                onSelectBill={handleSelectBill}
                onNewBill={handleStartNewBill}
              />
              <FuzzySearchModal
                open={isGroupSearchOpen}
                onOpenChange={setIsGroupSearchOpen}
                onSelectBill={handleSelectBill}
                onSelectGroup={handleSelectGroup}
              />
            </>
          ) : (
            <LoadingScreen message="Loading group..." />
          )
        ) : (
          <>
            {isReadOnly && (
              <div className="bg-primary/10 border-b border-primary/20 py-2.5 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 animate-in slide-in-from-top duration-300 flex-none text-[11px] sm:text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Eye className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="font-bold text-foreground truncate">
                    {user
                      ? "Read-Only Mode — Only the bill owner can edit this bill."
                      : "Shared Bill (Read-Only) — Viewing mode only. Editing is disabled."}
                  </span>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  className="h-7 text-[10px] font-bold ml-2 shrink-0 px-2.5"
                  onClick={() => setIsReadOnlyModalOpen(true)}
                >
                  Start New Bill
                </Button>
              </div>
            )}

            <CreateBillModal
              open={isReadOnlyModalOpen}
              onOpenChange={setIsReadOnlyModalOpen}
              onSubmit={handleStartNewBill}
            />

              {/* Header - Fixed & Safe-Area Aware */}
              <div className="flex-none px-4 sm:px-6 md:px-8 lg:px-10 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:pt-6 w-full max-w-full md:max-w-[94%] 2xl:max-w-[2000px] mx-auto">
                <header className="flex justify-between items-center mb-1.5 sm:mb-3 md:mb-5 gap-1.5 sm:gap-3">
                  <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleBackFromEditor}
                      className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl shrink-0 touch-manipulation active:scale-95"
                      title={returnToGroupId ? "Back to Group" : "Back to Bills"}
                      aria-label={returnToGroupId ? "Back to Group" : "Back to Bills"}
                    >
                      <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </Button>
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                      <div className="hidden xs:flex p-1.5 sm:p-2 bg-foreground rounded-xl shadow-lg shadow-black/10 shrink-0">
                        <AppLogo className="w-4 h-4 sm:w-5 sm:h-5 text-background" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <h1 className="text-sm sm:text-lg md:text-xl font-black tracking-tight text-foreground truncate" title={billName || "Untitled Bill"}>
                            {billName || "Untitled Bill"}
                          </h1>
                          <span className="hidden md:inline-flex text-[9px] text-muted-foreground border border-foreground/10 uppercase font-black tracking-[0.2em] bg-foreground/5 px-2 py-0.5 rounded-full shrink-0">
                            {currentBillId ? `SESSION ${currentBillId.slice(0, 8)}` : "LIVE SESSION"}
                          </span>
                        </div>
                        {location && (
                          <p className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1 font-medium truncate mt-0.5" title={location}>
                            <MapPin className="w-3 h-3 text-muted-foreground shrink-0" />
                            <span className="truncate">{location}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                    <Button
                      variant={view === 'editor' ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setView('editor');
                        if (mobileTab !== 'people' && mobileTab !== 'items') {
                          setMobileTab('items');
                        }
                      }}
                      className="hidden md:flex gap-2 rounded-xl h-9"
                    >
                      <Receipt className="w-4 h-4" /> Editor
                    </Button>
                    <Button
                      variant={view === 'summary' ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setView('summary');
                        setMobileTab('summary');
                      }}
                      className="hidden md:flex gap-2 rounded-xl h-9"
                    >
                      <CreditCard className="w-4 h-4" /> Summary
                    </Button>
                    <Button
                      variant={view === 'settings' ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setView('settings');
                        setMobileTab('settings');
                      }}
                      className="hidden md:flex gap-2 rounded-xl h-9"
                    >
                      <Settings className="w-4 h-4" /> Settings
                    </Button>
                    <ShareButton />
                    <a
                      href="https://github.com/mudoker/ledger"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="View GitHub repository"
                      className="hidden sm:block"
                    >
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl border-foreground/10 hover:bg-foreground/5"
                      >
                        <Github className="w-4 h-4" />
                      </Button>
                    </a>
                    <UiVersionSwitcher variant="v1" compact className="hidden sm:inline-flex" />
                    <AuthButton onOpenSettings={handleOpenSettings} />
                    <ModeToggle />
                  </div>
                </header>
              </div>

              <DiscrepancyBanner />

              {/* Main Content - Flex Grow */}
              <main className="flex-1 w-full mx-auto max-w-full md:max-w-[94%] 2xl:max-w-[2000px] px-1 sm:px-6 md:px-8 lg:px-10 md:pt-0 overflow-hidden relative flex flex-col min-h-0">
                <PullToRefresh onRefresh={handleRefreshActiveBill} className="flex-1 flex flex-col min-h-0">
                  {/* Desktop Grid Layout */}
                  <div className="hidden md:flex flex-1 min-h-0 h-full overflow-hidden">
                    {view === 'editor' && (
                      <ResizableSplit
                        left={<PeopleSection />}
                        right={<ItemsSection />}
                        defaultLeftPercent={35}
                        minLeftPercent={22}
                        maxLeftPercent={50}
                      />
                    )}
                    {view === 'summary' && (
                      <div className="h-full overflow-hidden max-w-5xl xl:max-w-6xl mx-auto w-full flex flex-col min-h-0">
                        <SummarySection />
                      </div>
                    )}
                    {view === 'settings' && (
                      <div className="h-full overflow-hidden max-w-4xl mx-auto w-full flex flex-col min-h-0">
                        <BillConfiguration />
                      </div>
                    )}
                  </div>

                  {/* Mobile Tab Layout - Native scroll with no touch-interception wrappers */}
                  <div className="md:hidden flex-1 relative overflow-hidden flex flex-col pb-0 min-h-0">
                    {mobileTab === 'people' && (
                      <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden">
                        <PeopleSection />
                      </div>
                    )}
                    {mobileTab === 'items' && (
                      <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden">
                        <ItemsSection />
                      </div>
                    )}
                    {mobileTab === 'summary' && (
                      <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden">
                        <SummarySection />
                      </div>
                    )}
                    {mobileTab === 'settings' && (
                      <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden">
                        <BillConfiguration />
                      </div>
                    )}
                  </div>
                </PullToRefresh>
              </main>

              {/* Mobile Bottom Nav */}
              <BottomNav
                items={[
                  {
                    id: 'people',
                    label: 'People',
                    icon: Users,
                    badge: people.length,
                    onClick: () => {
                      setMobileTab('people');
                      setView('editor');
                    },
                  },
                  {
                    id: 'items',
                    label: 'Items',
                    icon: Receipt,
                    badge: items.length,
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
                activeId={mobileTab}
                desktopHidden={true}
              />

              {/* Desktop Footer */}
              <footer className="hidden md:flex flex-col items-center gap-1 mt-2 text-center text-[11px] text-muted-foreground shrink-0 pb-2">
                <p>Designed for easy splitting even with late arrivals & sponsors.</p>
                {user && (
                  <Button
                    variant="link"
                    onClick={signOut}
                    className="text-xs text-muted-foreground hover:text-foreground font-semibold p-0 h-auto underline-offset-4 hover:underline"
                  >
                    Log out
                  </Button>
                )}
              </footer>
          </>
        )}
      </div>
    </TooltipProvider>
  )
}

export default App
