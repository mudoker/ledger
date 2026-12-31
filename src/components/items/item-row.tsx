import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { MoreHorizontal, Trash2, Edit2, Users, Check, X, Plus, Minus } from "lucide-react";
import { useBillStore, type Item } from "@/store/useBillStore";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { CurrencyInput } from "@/components/shared/currency-input";
import { DeleteConfirmationModal } from "@/components/shared/delete-confirmation-modal";

export function ItemRow({ item }: { item: Item }) {
    const { updateItem, removeItem, people, isReadOnly } = useBillStore();
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(item.name);
    const [price, setPrice] = useState(item.price);
    const [quantity, setQuantity] = useState(item.quantity?.toString() || "1");
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const handleSave = () => {
        const newQty = Math.max(1, parseInt(quantity) || 1);
        const assignments = item.assignments || {};
        const clampedAssignments: Record<string, number> = {};
        for (const [pId, pVal] of Object.entries(assignments)) {
            clampedAssignments[pId] = Math.max(1, Math.min(newQty, Math.round(Number(pVal) || 1)));
        }

        updateItem(item.id, {
            name: name.trim() || item.name,
            price,
            quantity: newQty,
            assignments: clampedAssignments,
        });
        setIsEditing(false);
    };

    const handleCancel = () => {
        setName(item.name);
        setPrice(item.price);
        setQuantity(item.quantity?.toString() || "1");
        setIsEditing(false);
    };

    const togglePerson = (personId: string) => {
        if (isReadOnly) return;
        const assignments = item.assignments || {};
        const newAssignments = { ...assignments };
        if (newAssignments[personId] !== undefined) {
            delete newAssignments[personId];
        } else {
            newAssignments[personId] = 1;
        }
        updateItem(item.id, { assignments: newAssignments });
    };

    const updatePersonQty = (personId: string, qtyVal: number) => {
        if (isReadOnly) return;
        const maxQty = Math.max(1, Math.round(item.quantity || 1));
        const sanitizedQty = Math.max(1, Math.min(maxQty, Math.round(qtyVal)));
        const assignments = item.assignments || {};
        const newAssignments = { ...assignments, [personId]: sanitizedQty };
        updateItem(item.id, { assignments: newAssignments });
    };

    const toggleAll = () => {
        if (isReadOnly) return;
        const maxQty = Math.max(1, Math.round(item.quantity || 1));
        const assignments = item.assignments || {};
        const allAssignedCount = people.filter(p => assignments[p.id] !== undefined).length;
        const everyoneAssigned = people.length > 0 && allAssignedCount === people.length;

        if (everyoneAssigned) {
            updateItem(item.id, { assignments: {} });
        } else {
            const newAssignments: Record<string, number> = {};
            people.forEach(p => {
                newAssignments[p.id] = Math.max(1, Math.min(maxQty, Math.round(Number(assignments[p.id]) || 1)));
            });
            updateItem(item.id, { assignments: newAssignments });
        }
    };

    const qty = Math.max(1, item.quantity || 1);
    const lineTotal = (item as any).totalPrice !== undefined
        ? Number((item as any).totalPrice)
        : Number(item.price || 0) * qty;
    const unitPrice = Number(item.price || 0);
    const assignments = item.assignments || {};
    const assignedPeopleIds = Object.keys(assignments);
    const assignedPeople = people.filter(p => assignments[p.id] !== undefined);
    const totalClaimedQty = Object.values(assignments).reduce((sum, pQty) => {
        return sum + Math.min(pQty, qty);
    }, 0);

    const getPersonShare = (pQty: number) => {
        const cappedPQty = Math.min(pQty, qty);
        if (totalClaimedQty <= 0) return 0;

        if (totalClaimedQty >= qty) {
            return (cappedPQty / totalClaimedQty) * lineTotal;
        } else {
            return (cappedPQty / qty) * lineTotal;
        }
    };

    return (
        <div className="relative group bg-card border border-foreground/[0.06] rounded-2xl p-3 sm:p-3.5 hover:border-primary/30 transition-colors">
            {isEditing ? (
                <div className="space-y-2.5 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">Edit Item</span>
                        <div className="flex gap-1">
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg" onClick={handleCancel}>
                                <X className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-primary hover:bg-primary/10 rounded-lg" onClick={handleSave}>
                                <Check className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                    <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-9 bg-background/50 border-border rounded-xl focus-visible:ring-1 focus-visible:ring-primary/40 font-semibold px-3 text-[13px]"
                        autoFocus
                        placeholder="Item name"
                        onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                    />
                    <div className="flex gap-2.5 items-end">
                        <div className="space-y-1 w-20 shrink-0">
                            <Label className="text-[11px] font-medium text-muted-foreground pl-0.5">Qty</Label>
                            <Input
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className="h-9 bg-background/50 border-border rounded-xl text-center font-semibold text-xs"
                                type="number"
                                min={1}
                                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                            />
                        </div>
                        <div className="space-y-1 flex-1 min-w-0">
                            <Label className="text-[11px] font-medium text-muted-foreground pl-0.5">Total Price</Label>
                            <CurrencyInput
                                value={price}
                                onChange={setPrice}
                                className="h-9 bg-background/50 border-border rounded-xl text-right font-semibold text-xs"
                                showCurrencySymbol={true}
                            />
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    {/* Compact Single Top Row: Name + Price + Split Trigger + Actions */}
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                    className="font-bold text-sm tracking-tight text-foreground truncate"
                                    title={item.name}
                                >
                                    {item.name}
                                </span>
                                {qty > 1 && (
                                    <span className="text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full border border-primary/20 shrink-0 tabular-nums leading-none">
                                        ×{qty}
                                    </span>
                                )}
                            </div>
                            {qty > 1 && (
                                <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                                    {formatCurrency(unitPrice)} each
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs sm:text-[13px] font-bold tabular-nums text-foreground">
                                {formatCurrency(lineTotal)}
                            </span>

                            {/* Stable inline Split Modifier Popover Trigger */}
                            <Popover>
                                <PopoverTrigger asChild>
                                    <button
                                        type="button"
                                        aria-label={isReadOnly ? "View splits" : "Modify splits"}
                                        title={isReadOnly ? "View splits" : (assignedPeopleIds.length > 0 ? "Modify splits" : "Assign shares")}
                                        className={cn(
                                            "inline-flex items-center justify-center gap-1 h-7 px-2.5 rounded-full border text-[11px] font-semibold transition-colors shrink-0 cursor-pointer touch-manipulation active:scale-95 tabular-nums",
                                            assignedPeopleIds.length > 0
                                                ? "border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
                                                : "border-border/70 bg-foreground/[0.04] text-muted-foreground hover:text-foreground hover:bg-foreground/[0.08]"
                                        )}
                                    >
                                        <Users className="w-3 h-3 shrink-0" />
                                        <span>
                                            {assignedPeopleIds.length > 0
                                                ? assignedPeopleIds.length
                                                : (isReadOnly ? '0' : 'Split')}
                                        </span>
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[min(340px,calc(100vw-2rem))] p-0 border-border shadow-2xl overflow-hidden" align="end">
                                    <div className="p-3 sm:p-3.5 border-b border-border/60 bg-muted/30">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="space-y-0.5 min-w-0 flex-1">
                                                <div className="font-bold text-[11px] uppercase tracking-wider text-foreground truncate" title={item.name}>{item.name}</div>
                                                <div className="text-[10px] font-medium text-muted-foreground tabular-nums">
                                                    {formatCurrency(lineTotal)} · {qty} {qty === 1 ? "unit" : "units"}
                                                </div>
                                            </div>
                                            {!isReadOnly && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 text-[10px] font-bold uppercase px-2.5 text-primary hover:bg-primary/10 rounded-full border border-primary/25 shrink-0"
                                                    onClick={toggleAll}
                                                >
                                                    {people.length > 0 && assignedPeopleIds.length === people.length ? "Clear all" : "Split all"}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                    <div className="max-h-64 sm:max-h-72 overflow-y-auto overscroll-contain">
                                        <div className="p-2 space-y-1">
                                            {people.map((p) => {
                                                const pQty = assignments[p.id];
                                                const isSelected = pQty !== undefined;
                                                return (
                                                    <div
                                                        key={p.id}
                                                        className={cn(
                                                            "min-h-[42px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border transition-colors duration-100",
                                                            isSelected ? "bg-primary/10 border-primary/20" : "hover:bg-foreground/5 border-transparent"
                                                        )}
                                                    >
                                                        <button
                                                            type="button"
                                                            disabled={isReadOnly}
                                                            onClick={() => !isReadOnly && togglePerson(p.id)}
                                                            className={cn(
                                                                "flex flex-1 min-w-0 items-center gap-2.5 text-left",
                                                                !isReadOnly && "cursor-pointer"
                                                            )}
                                                        >
                                                            <span
                                                                className={cn(
                                                                    "w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors duration-100",
                                                                    isSelected
                                                                        ? "border-primary bg-primary text-primary-foreground"
                                                                        : "border-foreground/20 bg-background/50"
                                                                )}
                                                            >
                                                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                                            </span>
                                                            <span className={cn("text-xs font-semibold tracking-tight flex items-center gap-1.5 min-w-0 flex-1", isSelected ? "text-foreground" : "text-muted-foreground")}>
                                                                <span className="truncate">{p.name}</span>
                                                                {!(p.userId || p.email) && (
                                                                    <span className="text-[8px] font-bold uppercase px-1 py-0.5 rounded bg-muted text-muted-foreground border border-border shrink-0 leading-none">
                                                                        Anon
                                                                    </span>
                                                                )}
                                                            </span>
                                                        </button>
                                                        <div className="flex items-center gap-1.5 shrink-0 min-w-[68px] justify-end">
                                                            {isSelected && qty > 1 && (
                                                                <div
                                                                    className="flex items-center gap-0.5 bg-background/80 px-1 py-0.5 rounded-lg border border-border"
                                                                    onClick={(e) => e.stopPropagation()}
                                                                >
                                                                    {isReadOnly ? (
                                                                        <span className="text-[10px] font-bold text-foreground tabular-nums px-1">
                                                                            ×{Math.round(pQty)}/{qty}
                                                                        </span>
                                                                    ) : (
                                                                        <>
                                                                            <button
                                                                                type="button"
                                                                                disabled={Math.round(pQty) <= 1}
                                                                                className="h-5 w-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/10 disabled:opacity-30 disabled:pointer-events-none transition-colors touch-manipulation"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    updatePersonQty(p.id, Math.round(pQty || 1) - 1);
                                                                                }}
                                                                                title="Decrease quantity"
                                                                            >
                                                                                <Minus className="w-2.5 h-2.5" />
                                                                            </button>
                                                                            <Input
                                                                                type="number"
                                                                                value={Math.round(pQty)}
                                                                                onChange={(e) => {
                                                                                    const parsed = parseInt(e.target.value, 10);
                                                                                    updatePersonQty(p.id, isNaN(parsed) ? 1 : parsed);
                                                                                }}
                                                                                className="h-5 w-6 text-[10px] p-0 text-center font-bold bg-transparent border-none focus-visible:ring-0 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                                                step={1}
                                                                                min={1}
                                                                                max={qty}
                                                                                onClick={(e) => e.stopPropagation()}
                                                                            />
                                                                            <button
                                                                                type="button"
                                                                                disabled={Math.round(pQty) >= qty}
                                                                                className="h-5 w-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/10 disabled:opacity-30 disabled:pointer-events-none transition-colors touch-manipulation"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    updatePersonQty(p.id, Math.round(pQty || 1) + 1);
                                                                                }}
                                                                                title="Increase quantity"
                                                                            >
                                                                                <Plus className="w-2.5 h-2.5" />
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            )}
                                                            <span className={cn("text-[11px] font-semibold tabular-nums text-right", isSelected ? "text-primary" : "text-transparent select-none")}>
                                                                {isSelected ? formatCurrency(getPersonShare(pQty)) : "0"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            {people.length === 0 && (
                                                <div className="flex flex-col items-center justify-center py-8 gap-2 opacity-40">
                                                    <Users className="w-7 h-7" />
                                                    <p className="text-[10px] font-bold uppercase tracking-wider">Awaiting participants</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </PopoverContent>
                            </Popover>

                            {!isReadOnly && (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Item options"
                                            className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-foreground/10 rounded-full transition-colors shrink-0 touch-manipulation active:scale-95"
                                        >
                                            <MoreHorizontal className="w-4 h-4" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-36 p-1.5 border-border shadow-2xl" align="end">
                                        <div className="flex flex-col gap-0.5">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="justify-start h-8 text-xs font-medium gap-2 rounded-lg"
                                                onClick={() => {
                                                    setName(item.name);
                                                    setPrice(item.price);
                                                    setQuantity(item.quantity?.toString() || "1");
                                                    setIsEditing(true);
                                                }}
                                            >
                                                <Edit2 className="w-3.5 h-3.5" /> Edit Details
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="justify-start h-8 text-xs font-medium gap-2 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                onClick={() => setShowDeleteModal(true)}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" /> Delete Item
                                            </Button>
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            )}
                        </div>
                    </div>

                    {/* Compact Participant Chips Row (only shown when someone is assigned) */}
                    {people.length > 0 && assignedPeople.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-border/40 flex flex-wrap items-center gap-1.5">
                            {assignedPeople.slice(0, 8).map(p => {
                                const pQty = assignments[p.id];
                                const pShare = getPersonShare(pQty);
                                const isAppMember = Boolean(p.userId || p.email);

                                return (
                                    <Popover key={p.id}>
                                        <PopoverTrigger asChild>
                                            <button
                                                type="button"
                                                title={`${p.name}: ${formatCurrency(pShare)} ${qty > 1 && Math.round(pQty) > 1 ? `(${Math.round(pQty)} of ${qty} portions)` : ''}`}
                                                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium border bg-foreground/[0.04] hover:bg-foreground/[0.08] border-border/60 text-foreground/90 transition-colors inline-flex items-center gap-1 cursor-pointer touch-manipulation active:scale-95"
                                            >
                                                <span className="truncate max-w-[90px] sm:max-w-[120px]">{p.name}</span>
                                                {qty > 1 && Math.round(pQty) > 1 && (
                                                    <span className="text-[10px] font-semibold text-primary tabular-nums">×{Math.round(pQty)}</span>
                                                )}
                                            </button>
                                        </PopoverTrigger>
                                        <PopoverContent side="top" align="center" sideOffset={6} className="w-auto min-w-[140px] max-w-xs text-xs p-2.5 space-y-1 shadow-2xl border-border rounded-xl z-[200]">
                                            <div className="flex items-center gap-1.5 font-bold">
                                                <span className="text-foreground">{p.name}</span>
                                                {isAppMember ? (
                                                    <span className="text-[8px] font-bold uppercase px-1 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 shrink-0 leading-none">
                                                        Member
                                                    </span>
                                                ) : (
                                                    <span className="text-[8px] font-bold uppercase px-1 py-0.5 rounded bg-muted text-muted-foreground border border-border shrink-0 leading-none">
                                                        Anon
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-primary font-bold text-xs tabular-nums">
                                                {formatCurrency(pShare)}
                                                {qty > 1 && Math.round(pQty) > 1 && (
                                                    <span className="text-muted-foreground font-normal ml-1.5 text-[11px]">
                                                        ({Math.round(pQty)} of {qty} portions)
                                                    </span>
                                                )}
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                );
                            })}
                            {assignedPeople.length > 8 && (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <button
                                            type="button"
                                            className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 cursor-pointer hover:bg-primary/20 transition-colors tabular-nums"
                                        >
                                            +{assignedPeople.length - 8}
                                        </button>
                                    </PopoverTrigger>
                                    <PopoverContent side="top" align="center" sideOffset={6} className="w-auto min-w-[160px] max-w-xs text-xs p-2.5 space-y-1.5 shadow-2xl border-border rounded-xl z-[200]">
                                        <div className="font-bold text-muted-foreground text-[10px] uppercase">
                                            +{assignedPeople.length - 8} More
                                        </div>
                                        <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                                            {assignedPeople.slice(8).map(extra => (
                                                <div key={extra.id} className="flex justify-between items-center gap-3 text-xs">
                                                    <span className="truncate text-foreground font-medium">{extra.name}</span>
                                                    <span className="font-bold text-primary tabular-nums">{formatCurrency(getPersonShare(assignments[extra.id]))}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            )}
                        </div>
                    )}
                </>
            )}

            <DeleteConfirmationModal
                open={showDeleteModal}
                onOpenChange={setShowDeleteModal}
                title="Delete Item?"
                itemName={item.name}
                description={`Delete "${item.name}"? This cannot be undone.`}
                confirmText="Delete Item"
                onConfirm={() => {
                    removeItem(item.id);
                    setShowDeleteModal(false);
                }}
            />
        </div>
    );
}
