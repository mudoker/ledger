'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Crown,
  Folder,
  Globe,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Receipt,
  Scale,
  Search,
  Settings,
  Share2,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useGroupStore } from '@/store/useGroupStore';
import { useAppSettingsStore } from '@/store/useAppSettingsStore';
import { formatConciseRelativeTime } from '@/lib/format';
import { fetchVndRates } from '@/lib/currency';
import { resolveEffectivePayerName } from '@/lib/common-data-model';
import { ModeToggle } from '@/components/layout/mode-toggle';
import { UiVersionSwitcher } from '@/components/shared/ui-version-switcher';
import { TransferOwnershipModal } from '@/components/shared/transfer-ownership-modal';
import { EditGroupModal } from '@/components/shared/edit-group-modal';
import { CreateBillModal, type CreateBillFormData } from '@/components/shared/create-bill-modal';
import { DeleteConfirmationModal } from '@/components/shared/delete-confirmation-modal';
import { ParticipantCard } from '@/components/shared/participant-card';
import { SwipeableCard } from '@/components/shared/swipeable-card';
import { MoneyDisplay } from '@/components/shared/money-display';
import { PullToRefresh } from '@/components/shared/pull-to-refresh';
import { GroupSummary } from '@/components/groups/group-summary';
import { GroupConfiguration } from '@/components/groups/group-configuration';
import { V2FloatingDock, V2ScrollTopBar } from '@/components/v2/shell/v2-shell';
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
import type { BillGroupDetail } from '@/../db/types';

type GroupTab = 'bills' | 'members' | 'summary' | 'settings';
const TAB_ORDER: GroupTab[] = ['members', 'bills', 'summary', 'settings'];

export function V2GroupOverview({
  group,
  onBack,
  onSelectBill,
  onNewBill,
}: {
  group: BillGroupDetail;
  onBack: () => void;
  onSelectBill: (billId: string) => void;
  onNewBill?: (data: CreateBillFormData) => void;
}) {
  const { deleteGroup, fetchGroup, addGroupParticipant, removeGroupParticipant } = useGroupStore();
  const storageMode = useAppSettingsStore((s) => s.storageMode);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isCreateBillModalOpen, setIsCreateBillModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'group' }
    | { type: 'bill'; id: string; name: string }
    | { type: 'member'; id: string; name: string }
    | null
  >(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<GroupTab>('bills');
  const [tabDirection, setTabDirection] = useState(1);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [isAddingMember, setIsAddingMember] = useState(false);

  const switchTab = (next: GroupTab) => {
    if (next === activeTab) return;
    setTabDirection(TAB_ORDER.indexOf(next) > TAB_ORDER.indexOf(activeTab) ? 1 : -1);
    setActiveTab(next);
  };

  const handleRefresh = async () => {
    await Promise.allSettled([
      fetchGroup(group.id),
      useGroupStore.getState().fetchGroups(),
      fetchVndRates(true),
    ]);
    toast('Group synced');
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?groupId=${group.id}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast('Group link copied');
      if (group.is_owner && group.visibility !== 'public') {
        useGroupStore.getState().updateGroup(group.id, { visibility: 'public' }).catch(() => {});
      }
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast('Unable to copy link');
    }
  };

  const handleAddMember = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newMemberName.trim()) return;
    setIsAddingMember(true);
    try {
      await addGroupParticipant(group.id, newMemberName.trim(), newMemberEmail.trim() || null);
      setNewMemberName('');
      setNewMemberEmail('');
      toast('Participant added');
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleteLoading(true);
    try {
      if (deleteTarget.type === 'group') {
        await deleteGroup(group.id);
        toast('Group deleted');
        onBack();
      } else if (deleteTarget.type === 'bill') {
        const { useBillStore } = await import('@/store/useBillStore');
        await useBillStore.getState().deleteBill(deleteTarget.id);
        await fetchGroup(group.id);
        toast('Bill deleted');
      } else if (deleteTarget.type === 'member') {
        await removeGroupParticipant(group.id, deleteTarget.id);
        toast('Participant removed');
      }
    } finally {
      setIsDeleteLoading(false);
      setDeleteTarget(null);
    }
  };

  const filteredBills = useMemo(() => {
    const sorted = [...(group.bills || [])].sort((a, b) => {
      const timeA = new Date(a.created_at || a.updated_at || 0).getTime();
      const timeB = new Date(b.created_at || b.updated_at || 0).getTime();
      if (timeB !== timeA) return timeB - timeA;
      return a.id.localeCompare(b.id);
    });
    if (!filterQuery.trim()) return sorted;
    const q = filterQuery.toLowerCase().trim();
    return sorted.filter(
      (bill) =>
        bill.name.toLowerCase().includes(q) ||
        (bill.location && bill.location.toLowerCase().includes(q)) ||
        bill.items.some((item) => item.name.toLowerCase().includes(q))
    );
  }, [group.bills, filterQuery]);

  const localBillsCount = useMemo(() => {
    if (storageMode === 'cloud') return 0;
    return (group.bills || []).filter((b: any) => b.isLocal).length;
  }, [group.bills, storageMode]);

  return (
    <div className="flex min-h-[100dvh] flex-1 flex-col">
      <V2ScrollTopBar
        left={
          <button
            type="button"
            onClick={onBack}
            className="v2-glass-pill v2-pressable inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[var(--v2-text-primary)] cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden xs:inline">Groups</span>
          </button>
        }
        centerTitle={group.name}
        right={
          <>
            <button
              type="button"
              onClick={handleCopyLink}
              title="Copy group share link"
              aria-label="Copy group share link"
              className="v2-glass-pill v2-pressable v2-touch-target inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-[var(--v2-text-primary)] cursor-pointer"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Share2 className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
              )}
              <span className="hidden sm:inline">{copiedLink ? 'Copied' : 'Share'}</span>
            </button>
            {group.is_owner && (
              <>
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(true)}
                  title="Transfer ownership"
                  aria-label="Transfer ownership"
                  className="hidden sm:inline-flex v2-glass-pill v2-pressable h-9 w-9 items-center justify-center rounded-full text-[var(--v2-text-secondary)] hover:text-[var(--v2-text-primary)] cursor-pointer"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[var(--v2-accent)]" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ type: 'group' })}
                  title="Delete group"
                  aria-label="Delete group"
                  className="hidden sm:inline-flex v2-glass-pill v2-pressable h-9 w-9 items-center justify-center rounded-full text-rose-500 hover:bg-rose-500/12 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <UiVersionSwitcher compact />
            <ModeToggle />
          </>
        }
      />

      <PullToRefresh onRefresh={handleRefresh} className="flex flex-1 flex-col min-h-0">
        <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 pt-2 pb-32 space-y-5">
          {/* Focal Prism Group Hero */}
          <GlassSpecularCard tier="prism" className="rounded-[28px] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="v2-emblem flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
                  <Folder className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="v2-page-title font-bold text-[var(--v2-text-primary)] truncate">
                      {group.name}
                    </h1>
                    {group.is_owner && (
                      <button
                        type="button"
                        onClick={() => setIsEditModalOpen(true)}
                        aria-label="Edit group"
                        title="Edit group details"
                        className="v2-glass-pill v2-pressable v2-touch-target inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--v2-text-secondary)] hover:text-[var(--v2-text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                    <GlassBadge variant={group.is_owner ? 'accent' : 'default'}>
                      {group.is_owner ? <Crown className="h-2.5 w-2.5" /> : null}
                      <span>{group.is_owner ? 'Owner' : 'Member'}</span>
                    </GlassBadge>
                    <GlassBadge variant={group.visibility === 'restricted' ? 'default' : 'emerald'}>
                      {group.visibility === 'restricted' ? (
                        <Lock className="h-2.5 w-2.5" />
                      ) : (
                        <Globe className="h-2.5 w-2.5" />
                      )}
                      <span>{group.visibility === 'restricted' ? 'Restricted' : 'Public'}</span>
                    </GlassBadge>
                  </div>
                  {group.description ? (
                    <p className="mt-1 text-xs text-[var(--v2-text-secondary)]">
                      {group.description}
                    </p>
                  ) : null}
                  {group.owner_name && !group.is_owner ? (
                    <p className="mt-1 text-[11px] text-[var(--v2-text-muted)]">
                      Managed by {group.owner_name}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <GlassMetricStrip
              items={[
                {
                  label: 'Total Expenses',
                  value: <MoneyDisplay amount={group.total_amount} currency={group.currency} />,
                  detail: 'across linked bills',
                },
                {
                  label: 'Linked Bills',
                  value: group.total_bills,
                  detail: `${group.participants?.length || 0} members`,
                },
              ]}
            />
          </GlassSpecularCard>

          {/* Desktop Segmented Navigation */}
          <div className="hidden md:flex items-center justify-between gap-3">
            <GlassSegmentedControl
              layoutId="v2-group-tabs"
              value={activeTab}
              onChange={switchTab}
              options={[
                { id: 'bills', label: 'Bills', badge: group.total_bills, icon: Receipt },
                { id: 'members', label: 'Members', badge: group.participants?.length || 0, icon: Users },
                { id: 'summary', label: 'Summary', icon: Scale },
                {
                  id: 'settings',
                  label: 'Settings',
                  badge: group.payment_qrs?.length || undefined,
                  icon: Settings,
                },
              ]}
            />
          </div>

          {/* Active Tab Content */}
          <div className="v2-workspace-scope">
            <GlassDirectionSwap activeKey={activeTab} direction={tabDirection}>
              {activeTab === 'summary' && (
                <GroupSummary group={group} onSelectBill={onSelectBill} />
              )}

              {activeTab === 'members' && (
                <div className="space-y-4">
                  <GlassCard tier="surface" className="rounded-[24px] p-4 sm:p-5 space-y-3">
                    <div>
                      <h2 className="text-sm font-semibold text-[var(--v2-text-primary)] flex items-center gap-2">
                        <Users className="h-4 w-4 text-[var(--v2-accent)]" />
                        Group Participants
                      </h2>
                      <p className="mt-0.5 text-xs text-[var(--v2-text-secondary)]">
                        Auto-added to new group bills.
                      </p>
                    </div>

                    {group.is_owner && (
                      <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-2">
                        <input
                          placeholder="Name (e.g. Sarah)"
                          value={newMemberName}
                          onChange={(e) => setNewMemberName(e.target.value)}
                          className="v2-glass-input h-10 flex-1 rounded-xl px-3 text-xs font-medium"
                        />
                        <input
                          placeholder="Email (optional)"
                          type="email"
                          value={newMemberEmail}
                          onChange={(e) => setNewMemberEmail(e.target.value)}
                          className="v2-glass-input h-10 sm:w-52 rounded-xl px-3 text-xs font-medium"
                        />
                        <GlassButton
                          type="submit"
                          variant="primary"
                          size="md"
                          disabled={!newMemberName.trim() || isAddingMember}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isAddingMember ? 'Adding...' : 'Add'}</span>
                        </GlassButton>
                      </form>
                    )}
                  </GlassCard>

                  {!group.participants || group.participants.length === 0 ? (
                    <GlassEmptyState
                      icon={Users}
                      title="No participants yet"
                      description="Add members to pre-fill new bills."
                    />
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {group.participants.map((person, idx) => (
                        <ParticipantCard
                          key={person.id}
                          id={person.id}
                          name={person.name}
                          email={person.email}
                          index={idx}
                          isReadOnly={!group.is_owner}
                          className="v2-swipe-row"
                          onRemove={
                            group.is_owner
                              ? () => setDeleteTarget({ type: 'member', id: person.id, name: person.name })
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'bills' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="relative flex-1 max-w-md">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--v2-text-muted)]" />
                      <input
                        value={filterQuery}
                        onChange={(e) => setFilterQuery(e.target.value)}
                        placeholder="Filter bills or items..."
                        className="v2-glass-input h-10 w-full rounded-full pl-9 pr-9 text-xs font-medium"
                      />
                      {filterQuery && (
                        <button
                          type="button"
                          onClick={() => setFilterQuery('')}
                          aria-label="Clear filter"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--v2-text-muted)] hover:text-[var(--v2-text-primary)] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {localBillsCount > 0 && (
                        <GlassBadge variant="emerald">
                          <Shield className="h-2.5 w-2.5" />
                          <span>{localBillsCount} local</span>
                        </GlassBadge>
                      )}
                      {onNewBill && (
                        <GlassButton
                          variant="primary"
                          size="md"
                          onClick={() => setIsCreateBillModalOpen(true)}
                          className="h-10"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Bill</span>
                        </GlassButton>
                      )}
                    </div>
                  </div>

                  {group.bills.length === 0 ? (
                    <GlassEmptyState
                      icon={Receipt}
                      title="No bills in this group"
                      description="Add a new or existing bill."
                      action={
                        onNewBill ? (
                          <GlassButton
                            variant="primary"
                            size="sm"
                            onClick={() => setIsCreateBillModalOpen(true)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Create First Bill</span>
                          </GlassButton>
                        ) : undefined
                      }
                    />
                  ) : filteredBills.length === 0 ? (
                    <GlassEmptyState
                      icon={Search}
                      title="No matching bills"
                      description={`No bills match "${filterQuery}".`}
                      action={
                        <GlassButton variant="glass" size="sm" onClick={() => setFilterQuery('')}>
                          Clear Filter
                        </GlassButton>
                      }
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {filteredBills.map((bill) => {
                        const hostName =
                          resolveEffectivePayerName(bill.people, bill.host_id, bill.totalAmount) ||
                          bill.host_name ||
                          bill.people?.[0]?.name ||
                          null;
                        return (
                          <SwipeableCard
                            key={bill.id}
                            canDelete={group.is_owner}
                            onDelete={() =>
                              setDeleteTarget({ type: 'bill', id: bill.id, name: bill.name })
                            }
                            onClick={() => onSelectBill(bill.id)}
                            className="v2-swipe-row group"
                            contentClassName="p-3.5 sm:p-4 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--v2-border)] bg-[var(--v2-chip-bg)] text-[var(--v2-text-primary)]">
                                <Receipt className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <h3 className="truncate text-sm font-semibold text-[var(--v2-text-primary)]">
                                  {bill.name}
                                </h3>
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--v2-text-muted)]">
                                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                    <Clock className="h-2.5 w-2.5" />
                                    {formatConciseRelativeTime(bill.created_at || bill.updated_at)}
                                  </span>
                                  {storageMode !== 'cloud' && (bill as any).isLocal && (
                                    <GlassBadge variant="emerald">
                                      <Shield className="h-2.5 w-2.5" />
                                      <span>Local</span>
                                    </GlassBadge>
                                  )}
                                  {hostName && (
                                    <GlassBadge variant="accent">
                                      <Crown className="h-2.5 w-2.5" />
                                      <span className="max-w-[100px] truncate">{hostName}</span>
                                    </GlassBadge>
                                  )}
                                  {bill.location && (
                                    <span className="inline-flex items-center gap-1 truncate max-w-[110px]">
                                      <MapPin className="h-2.5 w-2.5 shrink-0" />
                                      <span className="truncate">{bill.location}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <MoneyDisplay
                                amount={bill.totalAmount}
                                currency={bill.currency || group.currency}
                                className="v2-tabular text-sm font-bold text-[var(--v2-text-primary)]"
                              />
                              <ChevronRight className="h-4 w-4 text-[var(--v2-text-muted)]" />
                            </div>
                          </SwipeableCard>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <GroupConfiguration
                  group={group}
                  onDeleteGroup={() => setDeleteTarget({ type: 'group' })}
                />
              )}
            </GlassDirectionSwap>
          </div>
        </div>
      </PullToRefresh>

      {/* Mobile Floating Dock */}
      <V2FloatingDock
        layoutId="v2-group-dock"
        activeId={activeTab}
        onChange={(id) => switchTab(id as GroupTab)}
        desktopHidden
        items={[
          { id: 'members', label: 'Members', icon: Users, badge: group.participants?.length || 0 },
          { id: 'bills', label: 'Bills', icon: Receipt, badge: group.total_bills },
          { id: 'summary', label: 'Summary', icon: Scale },
          {
            id: 'settings',
            label: 'Settings',
            icon: Settings,
            badge: group.payment_qrs?.length || undefined,
          },
        ]}
      />

      <EditGroupModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        group={group}
        onSuccess={() => {
          fetchGroup(group.id);
          useGroupStore.getState().fetchGroups().catch(() => {});
        }}
      />

      <TransferOwnershipModal
        open={isTransferModalOpen}
        onOpenChange={setIsTransferModalOpen}
        targetType="group"
        targetId={group.id}
        targetName={group.name}
        onSuccess={() => {
          fetchGroup(group.id);
        }}
      />

      {onNewBill && (
        <CreateBillModal
          open={isCreateBillModalOpen}
          onOpenChange={setIsCreateBillModalOpen}
          onSubmit={onNewBill}
          initialGroupId={group.id}
        />
      )}

      <DeleteConfirmationModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget?.type === 'group'
            ? 'Delete Group?'
            : deleteTarget?.type === 'bill'
            ? 'Delete Bill?'
            : 'Remove Participant?'
        }
        itemName={deleteTarget?.type === 'group' ? group.name : deleteTarget?.name}
        description={
          deleteTarget?.type === 'group'
            ? `Delete "${group.name}"?`
            : deleteTarget?.type === 'bill'
            ? `Delete "${deleteTarget?.name || 'this bill'}"? This cannot be undone.`
            : `Remove "${deleteTarget?.name}" from this group?`
        }
        warningNotice={
          deleteTarget?.type === 'group'
            ? 'Bills inside this group remain available as standalone bills.'
            : undefined
        }
        confirmText={deleteTarget?.type === 'member' ? 'Remove' : 'Delete'}
        isLoading={isDeleteLoading}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
