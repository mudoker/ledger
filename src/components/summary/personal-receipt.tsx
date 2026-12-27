'use client';

import React, { useState } from 'react';
import { useBillState } from "@/hooks/useBillState";
import { formatCurrency } from "@/lib/format";
import { getAvatarColor, getInitials } from "@/constants/colors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
} from "@/components/ui/select";
import {
    User,
    Crown,
    Heart,
    Sparkles,
    CheckCircle2,
    Copy,
    Check,
    ChevronLeft,
    ChevronRight,
    ArrowRight,
    Coins,
    Percent,
    AlertCircle,
    Info,
    Utensils,
    ArrowDownLeft
} from "lucide-react";

export function PersonalReceipt() {
    const {
        people,
        items,
        globalCharges,
        hostId,
        billName,
        location,
        calculate
    } = useBillState();

    const {
        rawCosts,
        totalCosts,
        finalPayables,
        sponsorSurpluses,
        sponsorReliefs,
        totalItemCost,
        settlementFlows,
        totalBill
    } = calculate();

    // Default to the host or first person
    const [selectedPersonId, setSelectedPersonId] = useState<string>(() => {
        if (hostId && people.some(p => p.id === hostId)) return hostId;
        return people[0]?.id || '';
    });
    const [copiedReceipt, setCopiedReceipt] = useState(false);

    // Active selected person (fallback to people[0] if selection is invalid)
    const selectedPerson = people.find(p => p.id === selectedPersonId) || people[0];
    const currentIndex = people.findIndex(p => p.id === selectedPerson?.id);

    if (!selectedPerson || people.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center text-muted-foreground border border-dashed rounded-3xl bg-card/20">
                <User className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-sm font-semibold">No participants found</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Add participants to view itemized personal receipts.</p>
            </div>
        );
    }

    const isHost = selectedPerson.id === hostId;
    const baseCost = rawCosts[selectedPerson.id] || 0;
    const totalCost = totalCosts[selectedPerson.id] || 0;
    const finalPay = finalPayables[selectedPerson.id] || 0;
    const upfrontPaid = selectedPerson.paidAmount || 0;
    const remainingToPay = isHost ? 0 : Math.max(0, finalPay - upfrontPaid);

    // Sponsorship states
    const surplusAmount = sponsorSurpluses ? (sponsorSurpluses[selectedPerson.id] || 0) : 0;
    const reliefAmount = sponsorReliefs ? (sponsorReliefs[selectedPerson.id] || 0) : 0;
    const isSponsor = Boolean(
        (selectedPerson.sponsorAmount || 0) >= totalCost - 0.0001 &&
        (selectedPerson.sponsorAmount || 0) > 0
    );
    const isUnderPledged = Boolean(
        (selectedPerson.sponsorAmount || 0) > 0 &&
        (selectedPerson.sponsorAmount || 0) < totalCost - 0.0001
    );

    // 1. Calculate line item consumption for selected person
    interface ClaimedItem {
        id: string;
        name: string;
        itemPrice: number;
        pQty: number;
        itemQty: number;
        totalClaimed: number;
        userShare: number;
        shareDesc: string;
    }

    const claimedItems: ClaimedItem[] = [];
    let totalUnassignedPrice = 0;
    const activePersonIds = new Set<string>();

    items.forEach((item) => {
        const assignments = item.assignments || {};
        const assignmentEntries = Object.entries(assignments).filter(([_, pQty]) => pQty > 0);
        const itemQty = item.quantity || 1;
        const itemPrice = item.price;

        if (assignmentEntries.length > 0) {
            assignmentEntries.forEach(([pId]) => activePersonIds.add(pId));
            const totalClaimedQty = assignmentEntries.reduce((sum, [_, q]) => sum + Math.min(q, itemQty), 0);
            const userQty = assignments[selectedPerson.id] || 0;

            if (userQty > 0) {
                const cappedUserQty = Math.min(userQty, itemQty);
                let userShare = 0;
                let shareDesc = "";

                if (totalClaimedQty >= itemQty) {
                    userShare = (cappedUserQty / totalClaimedQty) * itemPrice;
                    const participantCount = assignmentEntries.length;
                    if (participantCount === 1) {
                        shareDesc = `100% (${cappedUserQty}/${itemQty} qty)`;
                    } else {
                        const pct = Math.round((cappedUserQty / totalClaimedQty) * 100);
                        shareDesc = `Split ${participantCount} ways (${pct}%)`;
                    }
                } else {
                    userShare = (cappedUserQty / itemQty) * itemPrice;
                    const pct = Math.round((cappedUserQty / itemQty) * 100);
                    shareDesc = `${cappedUserQty}/${itemQty} portions (${pct}%)`;
                }

                claimedItems.push({
                    id: item.id,
                    name: item.name,
                    itemPrice,
                    pQty: userQty,
                    itemQty,
                    totalClaimed: totalClaimedQty,
                    userShare,
                    shareDesc
                });
            }

            if (totalClaimedQty < itemQty) {
                const totalAccounted = assignmentEntries.reduce((sum, [_, q]) => sum + (Math.min(q, itemQty) / itemQty) * itemPrice, 0);
                totalUnassignedPrice += Math.max(0, itemPrice - totalAccounted);
            }
        } else {
            totalUnassignedPrice += itemPrice;
        }
    });

    // 2. Communal item split share
    const effectiveSplitterIds = people.map(p => p.id);
    const isCommunalSplitter = effectiveSplitterIds.includes(selectedPerson.id);
    const communalShare = (isCommunalSplitter && totalUnassignedPrice > 0.01 && effectiveSplitterIds.length > 0)
        ? totalUnassignedPrice / effectiveSplitterIds.length
        : 0;

    // 3. Proportional global charges (taxes, tips, fees, discounts)
    const sumAllRaw = Object.values(rawCosts).reduce((a, b) => a + b, 0);
    const personRatio = sumAllRaw > 0 ? (baseCost / sumAllRaw) : (effectiveSplitterIds.length > 0 ? 1 / effectiveSplitterIds.length : 0);

    const allocatedCharges = globalCharges.map(charge => {
        const fullAmount = charge.type === 'percent'
            ? (charge.amount / 100) * totalItemCost
            : charge.amount;
        const userPortion = fullAmount * personRatio;
        return {
            id: charge.id,
            name: charge.name,
            type: charge.type,
            rate: charge.amount,
            fullAmount,
            userPortion
        };
    });

    // 4. Settlement transfer instruction for this person
    const transferFlow = settlementFlows.find(f => f.from === selectedPerson.id || f.to === selectedPerson.id);
    const incomingFromGuests = settlementFlows.filter(f => f.to === selectedPerson.id);
    const totalToCollect = incomingFromGuests.reduce((sum, f) => sum + f.amount, 0);
    const hostPerson = people.find(p => p.id === hostId);

    // Format copyable text receipt for messenger / WhatsApp / Zalo
    const handleCopyReceipt = () => {
        let text = `RECEIPT BREAKDOWN: ${selectedPerson.name}\n`;
        if (billName) text += `Event: ${billName}\n`;
        if (location) text += `Location: ${location}\n`;
        text += `--------------------------------\n`;
        text += `Consumed Items:\n`;
        if (claimedItems.length === 0) {
            text += `  - No individual items claimed\n`;
        } else {
            claimedItems.forEach(item => {
                text += `  - ${item.name} (${item.shareDesc}): ${formatCurrency(item.userShare)}\n`;
            });
        }
        if (communalShare > 0) {
            text += `  - Communal / Shared items: ${formatCurrency(communalShare)}\n`;
        }
        text += `Items Subtotal: ${formatCurrency(baseCost)}\n`;

        if (allocatedCharges.length > 0) {
            text += `\nProportional Extras & Charges (${(personRatio * 100).toFixed(1)}% share):\n`;
            allocatedCharges.forEach(c => {
                const sign = c.userPortion >= 0 ? '+' : '';
                text += `  - ${c.name}: ${sign}${formatCurrency(c.userPortion)}\n`;
            });
            text += `Baseline Required Cost: ${formatCurrency(totalCost)}\n`;
        }

        if (isSponsor) {
            text += `\nSponsor Contribution:\n`;
            text += `  - Baseline Share: ${formatCurrency(totalCost)}\n`;
            text += `  - Pledged Surplus: +${formatCurrency(surplusAmount)}\n`;
            text += `  - Total Pledged: ${formatCurrency(selectedPerson.sponsorAmount)}\n`;
        } else if (reliefAmount > 0) {
            text += `\nSponsor Relief: -${formatCurrency(reliefAmount)} (Equal table subsidy)\n`;
        }

        if (upfrontPaid > 0) {
            text += `\nPaid Upfront (Advance Payment): -${formatCurrency(upfrontPaid)}\n`;
        }

        text += `--------------------------------\n`;
        text += `TOTAL TO PAY: ${formatCurrency(remainingToPay)}\n`;

        if (isHost) {
            text += `Role: Host (Settle venue total: ${formatCurrency(totalBill)})\n`;
            if (incomingFromGuests.length > 0) {
                text += `Collect from Guests (${incomingFromGuests.length} members):\n`;
                incomingFromGuests.forEach(f => {
                    const guest = people.find(p => p.id === f.from);
                    text += `  - Collect ${formatCurrency(f.amount)} from ${guest?.name || 'Guest'}\n`;
                });
            }
        } else if (transferFlow) {
            if (transferFlow.from === selectedPerson.id) {
                text += `Send ${formatCurrency(transferFlow.amount)} to ${hostPerson?.name || 'Host'}\n`;
            } else {
                text += `Host will reimburse ${formatCurrency(transferFlow.amount)}\n`;
            }
        }

        navigator.clipboard.writeText(text);
        setCopiedReceipt(true);
        setTimeout(() => setCopiedReceipt(false), 2000);
    };

    const handlePrev = () => {
        const prevIdx = (currentIndex - 1 + people.length) % people.length;
        setSelectedPersonId(people[prevIdx].id);
    };

    const handleNext = () => {
        const nextIdx = (currentIndex + 1) % people.length;
        setSelectedPersonId(people[nextIdx].id);
    };

    return (
        <div className="w-full min-w-0 max-w-full overflow-hidden animate-in fade-in duration-300">
            {/* Integrated Receipt Card */}
            <div className="relative w-full min-w-0 max-w-full rounded-2xl sm:rounded-3xl border border-foreground/10 bg-gradient-to-b from-card via-card/90 to-card/70 backdrop-blur-md p-3.5 sm:p-6 shadow-md shadow-black/5 overflow-hidden">
                {/* Decorative Background Glow */}
                <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-primary/5 pointer-events-none blur-3xl" />

                {/* Card Header: Dropdown selector, Steppers, Copy Action & Final Payable */}
                <div className="pb-3 sm:pb-4 border-b border-dashed border-border/80 space-y-2">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                        {/* Left Group: Participant Select Dropdown + Navigation Steppers + Copy */}
                        <div className="flex items-center gap-1 min-w-0 flex-1">
                            <div className="min-w-0 flex-1 max-w-[170px] xs:max-w-[210px] sm:max-w-[260px]">
                                <Select value={selectedPerson.id} onValueChange={setSelectedPersonId}>
                                    <SelectTrigger className="h-8 sm:h-9 px-2 sm:px-2.5 bg-muted/40 hover:bg-muted/60 border border-foreground/10 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 min-w-0 shadow-2xs">
                                        <div className={cn(
                                            "w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg flex items-center justify-center text-white font-black text-[9px] sm:text-[10px] shrink-0",
                                            getAvatarColor(selectedPerson.name)
                                        )}>
                                            {getInitials(selectedPerson.name)}
                                        </div>
                                        <span className="truncate">{selectedPerson.name}</span>
                                    </SelectTrigger>
                                    <SelectContent className="max-h-64 rounded-xl">
                                        {people.map(p => {
                                            const pFinal = finalPayables[p.id] || 0;
                                            const isPHost = p.id === hostId;
                                            const isPSponsor = (sponsorSurpluses && sponsorSurpluses[p.id] > 0) || ((p.sponsorAmount || 0) >= (totalCosts[p.id] || 0) && (p.sponsorAmount || 0) > 0);
                                            const isPRelief = sponsorReliefs && sponsorReliefs[p.id] > 0;

                                            return (
                                                <SelectItem key={p.id} value={p.id} className="text-xs font-medium py-1.5 cursor-pointer">
                                                    <div className="flex items-center justify-between w-full gap-2 min-w-0">
                                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                                            <div className={cn(
                                                                "w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0",
                                                                getAvatarColor(p.name)
                                                            )}>
                                                                {getInitials(p.name)}
                                                            </div>
                                                            <span className="truncate">{p.name}</span>
                                                            {isPHost && <Crown className="w-2.5 h-2.5 text-amber-500 shrink-0" />}
                                                            {isPSponsor && <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500/40 shrink-0" />}
                                                            {isPRelief && !isPSponsor && <Sparkles className="w-2.5 h-2.5 text-primary shrink-0" />}
                                                        </div>
                                                        <span className="font-mono text-[11px] font-bold text-muted-foreground tabular-nums shrink-0 ml-1 inline-flex items-center gap-0.5">
                                                            {pFinal < 0.01 ? (
                                                                <>
                                                                    <Check className="w-3 h-3 text-primary shrink-0" />
                                                                    <span>0</span>
                                                                </>
                                                            ) : formatCurrency(pFinal)}
                                                        </span>
                                                    </div>
                                                </SelectItem>
                                            );
                                        })}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Prev / Next Steppers */}
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 shrink-0"
                                onClick={handlePrev}
                                title="Previous participant"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 shrink-0"
                                onClick={handleNext}
                                title="Next participant"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </Button>

                            {/* Copy Action */}
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 shrink-0"
                                onClick={handleCopyReceipt}
                                title="Copy breakdown text"
                            >
                                {copiedReceipt ? (
                                    <Check className="w-3.5 h-3.5 text-primary" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                )}
                            </Button>
                        </div>

                        {/* Right: Final Payable Header */}
                        <div className="text-right shrink-0">
                            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                                Final Payable
                            </span>
                            <span className="text-sm xs:text-base sm:text-lg font-black text-primary tabular-nums inline-flex items-center justify-end gap-1">
                                {remainingToPay < 0.01 ? (
                                    <>
                                        <Check className="w-3.5 h-3.5 shrink-0" />
                                        <span>Paid</span>
                                    </>
                                ) : formatCurrency(remainingToPay)}
                            </span>
                        </div>
                    </div>

                    {/* Subheader: Badges & Participant Identifier */}
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0 pt-0.5">
                        {isHost && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 text-[10px] font-bold shrink-0">
                                <Crown className="w-3 h-3" /> Host
                            </span>
                        )}
                        {isSponsor && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-[10px] font-bold shrink-0">
                                <Heart className="w-3 h-3 fill-rose-500/30" /> Sponsor
                            </span>
                        )}
                        {reliefAmount > 0 && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/25 text-[10px] font-bold shrink-0">
                                <Sparkles className="w-3 h-3" /> Relief Beneficiary
                            </span>
                        )}
                        <span className="text-[11px] text-muted-foreground font-medium truncate max-w-[200px] xs:max-w-[280px]">
                            {selectedPerson.email || (billName ? `Session: ${billName}` : 'Session Member')}
                        </span>
                    </div>
                </div>

                {/* Section 1: Itemized Consumption Breakdown */}
                <div className="py-3 sm:py-3.5 space-y-2">
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                            <Utensils className="w-3.5 h-3.5 text-primary" /> Consumed Items ({claimedItems.length})
                        </span>
                        <span>Your Share</span>
                    </div>

                    {claimedItems.length === 0 ? (
                        <div className="py-2.5 px-3 rounded-xl bg-muted/20 border border-border/40 text-xs text-muted-foreground italic flex items-center gap-2">
                            <Info className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            No individual items assigned to this participant.
                        </div>
                    ) : (
                        <div className="space-y-1.5">
                            {claimedItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-2 p-2 sm:p-2.5 rounded-xl bg-muted/20 hover:bg-muted/30 transition-colors border border-border/40 text-xs min-w-0"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="font-semibold text-foreground truncate">{item.name}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mt-0.5 min-w-0 flex-wrap">
                                            <span className="font-mono shrink-0">{formatCurrency(item.itemPrice)}</span>
                                            <span>•</span>
                                            <span className="text-primary/90 font-medium truncate">{item.shareDesc}</span>
                                        </div>
                                    </div>
                                    <div className="font-bold text-foreground tabular-nums shrink-0 text-right whitespace-nowrap ml-2">
                                        {formatCurrency(item.userShare)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Communal Unassigned Share (if any) */}
                    {communalShare > 0 && (
                        <div className="flex items-center justify-between gap-2 p-2 sm:p-2.5 rounded-xl bg-primary/[0.03] border border-primary/15 text-xs min-w-0">
                            <div className="min-w-0 flex-1">
                                <span className="font-semibold text-foreground flex items-center gap-1.5 truncate">
                                    <Coins className="w-3 h-3 text-primary shrink-0" /> Communal Items Split
                                </span>
                                <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                                    Split equally among {effectiveSplitterIds.length} diners
                                </p>
                            </div>
                            <div className="font-bold text-foreground tabular-nums shrink-0 text-right whitespace-nowrap ml-2">
                                +{formatCurrency(communalShare)}
                            </div>
                        </div>
                    )}

                    {/* Base Consumption Subtotal */}
                    <div className="flex items-center justify-between pt-1 px-1 text-xs">
                        <span className="font-semibold text-muted-foreground">Items Subtotal</span>
                        <span className="font-bold text-foreground tabular-nums">{formatCurrency(baseCost)}</span>
                    </div>
                </div>

                {/* Section 2: Proportional Taxes, Extras & Adjustments */}
                <div className="py-2.5 border-t border-dashed border-border/80 space-y-2">
                    {allocatedCharges.length > 0 && (
                        <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                <span className="flex items-center gap-1.5">
                                    <Percent className="w-3.5 h-3.5 text-amber-500" /> Extras & Charges
                                </span>
                                <span className="text-[10px] text-muted-foreground font-medium">
                                    {(personRatio * 100).toFixed(1)}% share
                                </span>
                            </div>

                            <div className="space-y-1 pt-0.5">
                                {allocatedCharges.map(charge => {
                                    const isPositive = charge.userPortion >= 0;
                                    return (
                                        <div key={charge.id} className="flex items-center justify-between text-xs py-0.5 px-1 min-w-0">
                                            <div className="flex items-center gap-1.5 text-muted-foreground min-w-0 flex-1 truncate">
                                                <span className="truncate">{charge.name}</span>
                                                {charge.type === 'percent' && (
                                                    <span className="text-[9px] px-1 py-0.2 rounded bg-muted font-mono shrink-0">
                                                        {charge.rate}%
                                                    </span>
                                                )}
                                            </div>
                                            <span className={cn("font-semibold tabular-nums shrink-0 ml-2 whitespace-nowrap", isPositive ? "text-foreground" : "text-primary font-bold")}>
                                                {isPositive ? `+${formatCurrency(charge.userPortion)}` : formatCurrency(charge.userPortion)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Baseline Required Total */}
                            <div className="flex items-center justify-between pt-1 px-1 text-xs font-semibold text-muted-foreground border-t border-border/40">
                                <span>Required Baseline</span>
                                <span className="tabular-nums font-bold text-foreground">{formatCurrency(totalCost)}</span>
                            </div>
                        </div>
                    )}

                    {/* Section 3: Sponsorship Adjustment Lines */}
                    {(isSponsor || reliefAmount > 0 || isUnderPledged) && (
                        <div className={cn("space-y-1", allocatedCharges.length > 0 && "pt-1.5 border-t border-dashed border-border/60")}>
                            {isSponsor && (
                                <div className="flex items-center justify-between text-xs py-1 px-1 min-w-0 text-rose-600 dark:text-rose-400 font-bold">
                                    <span className="flex items-center gap-1.5 truncate">
                                        <Heart className="w-3.5 h-3.5 fill-rose-500/30 text-rose-500 shrink-0" />
                                        <span className="truncate">Sponsor Gift (Table Subsidy)</span>
                                    </span>
                                    <span className="tabular-nums shrink-0 ml-2 whitespace-nowrap">
                                        +{formatCurrency(surplusAmount)}
                                    </span>
                                </div>
                            )}

                            {reliefAmount > 0 && (
                                <div className="flex items-center justify-between text-xs py-1 px-1 min-w-0 text-primary font-bold">
                                    <span className="flex items-center gap-1.5 truncate">
                                        <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span className="truncate">Sponsor Relief (Table Subsidy)</span>
                                    </span>
                                    <span className="tabular-nums shrink-0 ml-2 whitespace-nowrap">
                                        -{formatCurrency(reliefAmount)}
                                    </span>
                                </div>
                            )}

                            {isUnderPledged && (
                                <div className="flex items-center justify-between text-xs py-1 px-1 min-w-0 text-amber-600 dark:text-amber-400 font-medium">
                                    <span className="flex items-center gap-1.5 truncate">
                                        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                        <span className="truncate">Sponsor Pledge (Below Baseline)</span>
                                    </span>
                                    <span className="font-mono text-[11px] text-muted-foreground shrink-0 ml-2 whitespace-nowrap">
                                        Min: {formatCurrency(totalCost)}
                                    </span>
                                </div>
                            )}

                            {/* Paid Upfront Deduction Line */}
                            {upfrontPaid > 0 && (
                                <div className="flex items-center justify-between text-xs py-1 px-1 min-w-0 text-emerald-600 dark:text-emerald-400 font-bold">
                                    <span className="flex items-center gap-1.5 truncate">
                                        <Coins className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                        <span className="truncate">Paid Upfront (Advance Payment)</span>
                                    </span>
                                    <span className="tabular-nums shrink-0 ml-2 whitespace-nowrap">
                                        -{formatCurrency(upfrontPaid)}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Paid Upfront Deduction Line when no other sponsorship items exist */}
                    {!isSponsor && reliefAmount <= 0 && !isUnderPledged && upfrontPaid > 0 && (
                        <div className="pt-1.5 border-t border-dashed border-border/60">
                            <div className="flex items-center justify-between text-xs py-1 px-1 min-w-0 text-emerald-600 dark:text-emerald-400 font-bold">
                                <span className="flex items-center gap-1.5 truncate">
                                    <Coins className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                    <span className="truncate">Paid Upfront (Advance Payment)</span>
                                </span>
                                <span className="tabular-nums shrink-0 ml-2 whitespace-nowrap">
                                    -{formatCurrency(upfrontPaid)}
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Final Total Line */}
                    <div className="flex items-center justify-between pt-2 pb-0.5 px-1 border-t-2 border-border/80 min-w-0">
                        <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground">
                            Total Payable
                        </span>
                        <span className="text-base sm:text-lg font-black text-primary tabular-nums shrink-0 ml-2 whitespace-nowrap inline-flex items-center gap-1">
                            {remainingToPay < 0.01 ? (
                                <>
                                    <Check className="w-4 h-4 shrink-0" />
                                    <span>Paid</span>
                                </>
                            ) : formatCurrency(remainingToPay)}
                        </span>
                    </div>
                </div>

                {/* Section 4: Settlement Instructions */}
                <div className="pt-2.5 border-t border-dashed border-border/80">
                    {isHost ? (
                        <div className="p-2.5 sm:p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col xs:flex-row xs:items-center justify-between gap-2 min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                                <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                                    <Crown className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400 block truncate">
                                        Host: Settles Venue Total ({formatCurrency(totalBill)})
                                    </span>
                                    {incomingFromGuests.length > 0 ? (
                                        <span className="text-[11px] text-amber-900/80 dark:text-amber-300/80 block truncate">
                                            Collects <span className="font-bold">{formatCurrency(totalToCollect)}</span> from {incomingFromGuests.length} members
                                        </span>
                                    ) : (
                                        <span className="text-[11px] text-amber-900/80 dark:text-amber-300/80 block truncate">
                                            All members settled
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : transferFlow ? (
                        transferFlow.from === selectedPerson.id ? (
                            <div className="p-2.5 sm:p-3 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-between gap-2 min-w-0">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center text-primary shrink-0">
                                        <ArrowRight className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <span className="text-[9px] uppercase font-bold text-muted-foreground block">
                                            Settlement Transfer
                                        </span>
                                        <span className="text-xs font-bold text-foreground truncate block">
                                            Pay <span className="text-primary font-black">{formatCurrency(transferFlow.amount)}</span> to {hostPerson?.name || 'Host'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="p-2.5 sm:p-3 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-between gap-2 min-w-0">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center text-primary shrink-0">
                                        <ArrowDownLeft className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <span className="text-[9px] uppercase font-bold text-muted-foreground block">
                                            Settlement Transfer
                                        </span>
                                        <span className="text-xs font-bold text-foreground truncate block">
                                            Host will reimburse <span className="text-primary font-black">{formatCurrency(transferFlow.amount)}</span>
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )
                    ) : (
                        <div className="p-2 rounded-xl bg-muted/30 border border-border/40 flex items-center gap-2 text-xs text-muted-foreground min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                            <span className="truncate">No settlement transfers needed. Fully balanced!</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
