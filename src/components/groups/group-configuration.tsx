'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tag,
  AlignLeft,
  Coins,
  Globe,
  Lock,
  QrCode,
  Plus,
  Trash2,
  Eye,
  Download,
  Check,
  Crown,
  Copy,
  CreditCard,
  User,
  CloudUpload,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CurrencyDropdown } from "@/components/shared/currency-dropdown";
import { TransferOwnershipModal } from "@/components/shared/transfer-ownership-modal";
import { DeleteConfirmationModal } from "@/components/shared/delete-confirmation-modal";
import { SettingsPageLayout } from "@/components/shared/settings-page-layout";
import { QrUploadButton } from "@/components/shared/qr-upload-button";
import { ParticipantCombobox } from "@/components/shared/participant-combobox";
import { useGroupStore } from "@/store/useGroupStore";
import { useAppSettingsStore } from "@/store/useAppSettingsStore";
import { useAuthStore } from "@/store/useAuthStore";
import type { BillGroupDetail, GroupPaymentQr } from "@/../db/types";

interface GroupConfigurationProps {
  group: BillGroupDetail;
  onDeleteGroup?: () => void;
}

export function GroupConfiguration({ group, onDeleteGroup }: GroupConfigurationProps) {
  const { updateGroup, addPaymentQr, removePaymentQr, fetchGroup } = useGroupStore();
  const storageMode = useAppSettingsStore((s) => s.storageMode);
  const isLocal = group.owner_id === 'local' || storageMode === 'local';

  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description || '');
  const [currency, setCurrency] = useState(group.currency || 'VND');
  const [visibility, setVisibility] = useState<'public' | 'restricted'>(group.visibility || 'public');

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Modals state
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isUploadQrModalOpen, setIsUploadQrModalOpen] = useState(false);
  const [previewQr, setPreviewQr] = useState<GroupPaymentQr | null>(null);
  const [qrToDelete, setQrToDelete] = useState<GroupPaymentQr | null>(null);

  // New QR form state
  const [newQrImage, setNewQrImage] = useState<string>('');
  const [newPayerName, setNewPayerName] = useState<string>('');
  const [newPayerId, setNewPayerId] = useState<string | null>(null);
  const [newQrNote, setNewQrNote] = useState<string>('');
  const [isUploadingQr, setIsUploadingQr] = useState(false);
  const [uploadError, setUploadError] = useState<string>('');

  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);

  useEffect(() => {
    setName(group.name);
    setDescription(group.description || '');
    setCurrency(group.currency || 'VND');
    setVisibility(group.visibility || 'public');
  }, [group.id, group.name, group.description, group.currency, group.visibility]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (!group.is_owner) return;

    const hasChanged =
      name !== group.name ||
      description !== (group.description || '') ||
      currency !== (group.currency || 'VND') ||
      visibility !== (group.visibility || 'public');

    if (!hasChanged) return;

    const timer = setTimeout(() => {
      setSaving(true);
      updateGroup(group.id, {
        name: name.trim(),
        description: description.trim() || null,
        currency,
        visibility,
      })
        .then(() => {
          setSaving(false);
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        })
        .catch((err) => {
          console.warn('Auto-save group settings error:', err);
          setSaving(false);
        });
    }, 1000);

    return () => clearTimeout(timer);
  }, [name, description, currency, visibility, group.is_owner, group.id, group.name, group.description, group.currency, group.visibility, updateGroup]);

  const handleUploadQrSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newQrImage) {
      setUploadError('Please choose a QR image');
      return;
    }
    if (!newPayerName.trim()) {
      setUploadError('Please select a payer');
      return;
    }

    setIsUploadingQr(true);
    setUploadError('');
    try {
      await addPaymentQr(group.id, {
        payerName: newPayerName.trim(),
        payerId: newPayerId,
        qrUrl: newQrImage,
        note: newQrNote.trim() || null,
      });

      setNewQrImage('');
      setNewPayerName('');
      setNewPayerId(null);
      setNewQrNote('');
      setIsUploadQrModalOpen(false);
      await fetchGroup(group.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload QR';
      setUploadError(msg);
    } finally {
      setIsUploadingQr(false);
    }
  };

  const handleCopyNote = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNoteId(id);
      setTimeout(() => setCopiedNoteId(null), 2000);
    } catch {
      // Clipboard copy fallback
    }
  };

  const handleConfirmDeleteQr = async () => {
    if (!qrToDelete) return;
    try {
      await removePaymentQr(group.id, qrToDelete.id);
      setQrToDelete(null);
      await fetchGroup(group.id);
    } catch (err) {
      console.error('Failed to remove QR code:', err);
    }
  };

  const paymentQrs: GroupPaymentQr[] = group.payment_qrs || [];
  const participants = useMemo(() => group.participants || [], [group.participants]);
  const authUser = useAuthStore((s) => s.user);

  const myParticipant = useMemo(() => {
    if (authUser) {
      const match = participants.find(
        (p) =>
          (p.userId && p.userId === authUser.id) ||
          (p.email && authUser.email && p.email.toLowerCase() === authUser.email.toLowerCase()) ||
          p.name.trim().toLowerCase() === authUser.name?.trim().toLowerCase()
      );
      if (match) return match;
    }
    if (group.is_owner && group.owner_name) {
      const match = participants.find(
        (p) => p.name.trim().toLowerCase() === group.owner_name?.trim().toLowerCase()
      );
      if (match) return match;
    }
    return null;
  }, [authUser, participants, group.is_owner, group.owner_name]);

  const quickCandidates = useMemo<Array<{ id: string; name: string; isMe: boolean }>>(() => {
    const list: Array<{ id: string; name: string; isMe: boolean }> = [];
    const addedNames = new Set<string>();

    if (myParticipant) {
      list.push({ id: myParticipant.id, name: myParticipant.name, isMe: true });
      addedNames.add(myParticipant.name.trim().toLowerCase());
    } else if (authUser?.name) {
      list.push({ id: 'me', name: authUser.name, isMe: true });
      addedNames.add(authUser.name.trim().toLowerCase());
    } else if (group.is_owner && group.owner_name) {
      list.push({ id: 'me', name: group.owner_name, isMe: true });
      addedNames.add(group.owner_name.trim().toLowerCase());
    }

    for (const p of participants) {
      if (list.length >= 4) break;
      const lower = p.name.trim().toLowerCase();
      if (!addedNames.has(lower)) {
        list.push({ id: p.id, name: p.name, isMe: false });
        addedNames.add(lower);
      }
    }

    return list;
  }, [myParticipant, authUser, group.is_owner, group.owner_name, participants]);

  return (
    <>
      <SettingsPageLayout
        title="Group Settings"
        subtitle="Details, access & payment QRs."
        saving={saving}
        saved={saved}
        isLocal={isLocal}
        admin={{
          isReadOnly: !group.is_owner,
          roleBadgeText: group.is_owner ? 'Owner' : 'Participant',
          adminTitle: group.is_owner ? 'Ownership' : 'Group Access',
          adminDescription: group.is_owner
            ? 'Transfer ownership or delete this group.'
            : `Managed by ${group.owner_name || 'owner'}. Read-only.`,
          onTransferClick: group.is_owner ? () => setIsTransferModalOpen(true) : undefined,
          onDeleteClick: group.is_owner ? () => setIsDeleteModalOpen(true) : undefined,
          transferButtonText: 'Transfer',
          deleteButtonText: 'Delete Group',
        }}
      >
        {/* Section 1: General */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-primary shrink-0" />
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                General
              </h3>
            </div>
            {!group.is_owner && (
              <span className="text-[10px] font-semibold text-muted-foreground px-2 py-0.5 rounded-full bg-muted/50 border border-border/50">
                Owner only
              </span>
            )}
          </div>

          <div className="rounded-[22px] border border-border/60 bg-card p-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Tag className="w-3 h-3 text-primary" /> Group Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  placeholder="Da Nang Trip"
                  value={name}
                  disabled={!group.is_owner}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 px-3 bg-background/60 border-border/70 rounded-xl focus-visible:ring-1 focus-visible:ring-primary/40 font-medium text-[13px] disabled:opacity-60"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Coins className="w-3 h-3 text-primary" /> Currency
                </Label>
                <CurrencyDropdown
                  value={currency}
                  onChange={(curr) => setCurrency(curr)}
                  variant="default"
                  className="h-9 bg-background/60"
                  disabled={!group.is_owner}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <AlignLeft className="w-3 h-3 text-primary" /> Description
              </Label>
              <Input
                placeholder="Short note"
                value={description}
                disabled={!group.is_owner}
                onChange={(e) => setDescription(e.target.value)}
                className="h-9 px-3 bg-background/60 border-border/70 rounded-xl focus-visible:ring-1 focus-visible:ring-primary/40 font-medium text-[13px] disabled:opacity-60"
              />
            </div>

            {/* Access Selector */}
            <div className="pt-3 border-t border-border/50 space-y-2">
              <Label className="text-xs font-medium text-muted-foreground block">
                Access
              </Label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!group.is_owner}
                  onClick={() => setVisibility('public')}
                  className={cn(
                    "p-3 rounded-2xl border text-left transition-colors cursor-pointer",
                    visibility === 'public'
                      ? "border-primary/45 bg-primary/10 ring-1 ring-primary/25"
                      : "border-border/60 bg-background/40 hover:bg-muted/40",
                    !group.is_owner && "cursor-default opacity-80"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <Globe className={cn("w-3.5 h-3.5 shrink-0", visibility === 'public' ? "text-primary" : "text-muted-foreground")} />
                      <span>Public Link</span>
                    </span>
                    {visibility === 'public' && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    View-only via link
                  </p>
                </button>

                <button
                  type="button"
                  disabled={!group.is_owner}
                  onClick={() => setVisibility('restricted')}
                  className={cn(
                    "p-3 rounded-2xl border text-left transition-colors cursor-pointer",
                    visibility === 'restricted'
                      ? "border-primary/45 bg-primary/10 ring-1 ring-primary/25"
                      : "border-border/60 bg-background/40 hover:bg-muted/40",
                    !group.is_owner && "cursor-default opacity-80"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <Lock className={cn("w-3.5 h-3.5 shrink-0", visibility === 'restricted' ? "text-primary" : "text-muted-foreground")} />
                      <span>Restricted</span>
                    </span>
                    {visibility === 'restricted' && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Members only
                  </p>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Payment QRs */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <QrCode className="w-3.5 h-3.5 text-primary shrink-0" />
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Payment QRs
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0 tabular-nums">
                {paymentQrs.length}
              </span>
            </div>

            {paymentQrs.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setUploadError('');
                  setIsUploadQrModalOpen(true);
                }}
                className="h-7 px-2.5 rounded-full text-[11px] font-semibold gap-1 bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>Upload QR</span>
              </Button>
            )}
          </div>

          <div className="rounded-[22px] border border-border/60 bg-card p-3 sm:p-4">
            {paymentQrs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-7 text-center space-y-2 px-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">No payment QRs yet</p>
                  <p className="text-xs text-muted-foreground">
                    Add VietQR, bank, or wallet QRs.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setUploadError('');
                    setIsUploadQrModalOpen(true);
                  }}
                  className="h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 mt-1 border-border/70"
                >
                  <Plus className="w-3.5 h-3.5 text-primary" />
                  <span>Upload QR</span>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {paymentQrs.map((qr) => (
                  <div
                    key={qr.id}
                    className="group relative p-3 rounded-2xl border border-border/60 bg-background/50 hover:bg-muted/30 transition-colors flex items-center gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewQr(qr)}
                      className="relative w-12 h-12 rounded-xl bg-white border border-border p-1 shrink-0 overflow-hidden hover:ring-2 hover:ring-primary transition-all cursor-pointer group/thumb"
                      title="View QR"
                    >
                      <img
                        src={qr.qrUrl}
                        alt={`${qr.payerName} QR`}
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-3.5 h-3.5 text-white" />
                      </div>
                    </button>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {group.owner_name && qr.payerName.trim().toLowerCase() === group.owner_name.trim().toLowerCase() ? (
                          <Crown className="w-3.5 h-3.5 text-primary shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[9px] font-bold shrink-0">
                            {qr.payerName[0]?.toUpperCase() || '?'}
                          </span>
                        )}
                        <h4 className="font-semibold text-xs text-foreground truncate" title={qr.payerName}>
                          {qr.payerName}
                        </h4>
                      </div>

                      {qr.note ? (
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground min-w-0">
                          <span className="truncate">{qr.note}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyNote(qr.id, qr.note!)}
                            className="text-muted-foreground hover:text-foreground shrink-0 p-0.5 rounded hover:bg-muted cursor-pointer"
                            title="Copy details"
                          >
                            {copiedNoteId === qr.id ? (
                              <Check className="w-3 h-3 text-primary" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground">No account note</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setPreviewQr(qr)}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                        title="View QR"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setQrToDelete(qr)}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete QR"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </SettingsPageLayout>

      {/* Upload QR Code Modal */}
      <Dialog open={isUploadQrModalOpen} onOpenChange={setIsUploadQrModalOpen}>
        <DialogContent
          showClose={true}
          className="w-[calc(100vw-24px)] sm:w-full max-w-md max-h-[88dvh] flex flex-col p-4 sm:p-5 text-foreground shadow-2xl rounded-2xl sm:rounded-3xl border border-border/80 bg-card overflow-hidden gap-0"
        >
          <DialogHeader className="pb-2.5 pr-8 border-b border-border/60 shrink-0 text-left space-y-0.5">
            <DialogTitle className="text-base font-bold tracking-tight">
              Upload Payment QR
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Attach a payment QR to a payer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadQrSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto overscroll-contain space-y-3 py-3 pr-0.5">
              {/* Image Picker */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <QrCode className="w-3 h-3 text-primary" /> QR Image <span className="text-destructive">*</span>
                </Label>

                {newQrImage ? (
                  <div className="flex items-center gap-3 p-3 rounded-2xl border border-border/70 bg-background/60">
                    <div className="w-14 h-14 rounded-xl bg-white border border-border p-1 shrink-0 overflow-hidden">
                      <img src={newQrImage} alt="Uploaded QR" className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-xs font-semibold text-foreground">QR ready</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setNewQrImage('')}
                        className="h-7 px-2 text-[11px] font-semibold text-destructive hover:bg-destructive/10 -ml-2"
                      >
                        Change image
                      </Button>
                    </div>
                  </div>
                ) : (
                  <QrUploadButton
                    variant="dropzone"
                    label="Click to upload QR code"
                    onImageSelected={(dataUrl) => {
                      setNewQrImage(dataUrl);
                      setUploadError('');
                    }}
                    onError={(err) => setUploadError(err.message)}
                  />
                )}
              </div>

              {/* Payer Selection */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <User className="w-3 h-3 text-primary" /> Payer <span className="text-destructive">*</span>
                </Label>

                {quickCandidates.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                    {quickCandidates.map((c) => {
                      const isSelected = newPayerName.trim().toLowerCase() === c.name.trim().toLowerCase();
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setNewPayerName(c.name);
                            setNewPayerId(c.id === 'me' ? null : c.id);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap select-none border",
                            isSelected
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted/40 hover:bg-muted/70 border-border/60 text-foreground"
                          )}
                        >
                          <span>{c.isMe ? `Me (${c.name})` : c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <ParticipantCombobox
                  participants={participants}
                  value={newPayerName}
                  selectedId={newPayerId}
                  onChange={(name, id) => {
                    setNewPayerName(name);
                    setNewPayerId(id);
                  }}
                  placeholder="Search members..."
                />
              </div>

              {/* Bank Note */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <CreditCard className="w-3 h-3 text-primary" /> Account Note <span className="font-normal opacity-70">(optional)</span>
                </Label>
                <Input
                  placeholder="Vietcombank 1029... or Momo"
                  value={newQrNote}
                  onChange={(e) => setNewQrNote(e.target.value)}
                  className="h-9 px-3 text-[13px] rounded-xl bg-background/60 border-border/70"
                />
              </div>

              {uploadError && (
                <p className="text-xs font-semibold text-destructive px-1">{uploadError}</p>
              )}
            </div>

            <DialogFooter className="pt-2.5 border-t border-border/60 shrink-0 flex-row justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsUploadQrModalOpen(false)}
                className="h-9 px-3 rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={!newQrImage || !newPayerName.trim() || isUploadingQr}
                className="h-9 px-4 rounded-xl text-xs font-bold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>{isUploadingQr ? 'Saving...' : 'Save QR'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* QR Preview Modal */}
      {previewQr && (
        <Dialog open={Boolean(previewQr)} onOpenChange={(open) => !open && setPreviewQr(null)}>
          <DialogContent
            showClose={true}
            className="w-[calc(100vw-24px)] sm:w-full max-w-sm p-5 text-foreground shadow-2xl rounded-3xl border border-border/80 bg-card flex flex-col items-center text-center gap-4"
          >
            <DialogHeader className="w-full pr-8 text-left space-y-0.5 pb-2 border-b border-border/50">
              <DialogTitle className="text-base font-bold text-foreground truncate">
                {previewQr.payerName}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Scan to pay
              </DialogDescription>
            </DialogHeader>

            <div className="w-60 h-60 sm:w-64 sm:h-64 p-3 bg-white rounded-2xl border border-border shadow-sm flex items-center justify-center overflow-hidden">
              <img
                src={previewQr.qrUrl}
                alt={`${previewQr.payerName} Payment QR`}
                className="w-full h-full object-contain"
              />
            </div>

            {previewQr.note && (
              <div className="w-full px-3 py-2 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between gap-2 text-left">
                <span className="text-xs font-medium text-foreground truncate">{previewQr.note}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopyNote(previewQr.id, previewQr.note!)}
                  className="h-7 px-2 text-[11px] font-semibold gap-1 shrink-0"
                >
                  {copiedNoteId === previewQr.id ? (
                    <>
                      <Check className="w-3 h-3 text-primary" />
                      <span className="text-primary">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
            )}

            <DialogFooter className="w-full flex-row gap-2 pt-1 sm:space-x-0">
              <a
                href={previewQr.qrUrl}
                download={`${previewQr.payerName}-Payment-QR.png`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs shadow-sm transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save Image</span>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewQr(null)}
                className="h-9 px-4 rounded-xl text-xs font-semibold"
              >
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete QR Confirmation Modal */}
      <DeleteConfirmationModal
        open={Boolean(qrToDelete)}
        onOpenChange={(open) => !open && setQrToDelete(null)}
        title="Remove Payment QR?"
        itemName={qrToDelete ? `${qrToDelete.payerName}'s QR code` : ''}
        description="Remove this payment QR code?"
        confirmText="Remove"
        onConfirm={handleConfirmDeleteQr}
      />

      {/* Transfer Ownership Modal */}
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

      {/* Delete Group Modal */}
      <DeleteConfirmationModal
        open={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        title="Delete Group?"
        itemName={group.name}
        description={`Delete "${group.name}"?`}
        warningNotice="Linked bills stay in your bills list as standalone bills."
        confirmText="Delete"
        onConfirm={async () => {
          if (onDeleteGroup) {
            onDeleteGroup();
          } else {
            await useGroupStore.getState().deleteGroup(group.id);
          }
        }}
      />
    </>
  );
}
