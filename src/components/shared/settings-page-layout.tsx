'use client';

import React from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Settings,
  Check,
  CloudUpload,
  Shield,
  UserCheck,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SettingsAdminProps {
  isReadOnly?: boolean;
  roleBadgeText?: string;
  adminTitle?: string;
  adminDescription?: string;
  onTransferClick?: () => void;
  onDeleteClick?: () => void;
  transferButtonText?: string;
  deleteButtonText?: string;
}

export interface SettingsPageLayoutProps {
  title: string;
  subtitle: string;
  icon?: React.ComponentType<{ className?: string }>;
  saving?: boolean;
  saved?: boolean;
  isLocal?: boolean;
  admin?: SettingsAdminProps;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

/**
 * Shared grouped layout for Bill Settings and Group Settings.
 * Matches the clean, executive aesthetic of V2AppSettingsPage.
 */
export function SettingsPageLayout({
  title,
  subtitle,
  icon: _Icon = Settings,
  saving = false,
  saved = false,
  isLocal = false,
  admin,
  children,
  className,
  contentClassName,
}: SettingsPageLayoutProps) {
  return (
    <Card
      className={cn(
        "v2-pane-transparent w-full h-full flex flex-col min-h-0 border-0 md:border md:border-border/40 bg-transparent md:bg-card/20 overflow-hidden shadow-none rounded-none md:rounded-2xl",
        className
      )}
    >
      {/* Clean Header */}
      <div className="px-1 sm:px-3 md:px-5 pt-0.5 md:pt-4 pb-3 shrink-0 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
            {title}
          </h2>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {subtitle}
          </p>
        </div>

        {/* Hairline Sync Status Pill */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-foreground/[0.04] border border-border/60 text-[10px] font-semibold text-muted-foreground shrink-0">
          {saving ? (
            <>
              <span className="w-2.5 h-2.5 border-[1.5px] border-muted-foreground/30 border-t-primary rounded-full animate-spin" />
              <span>Saving</span>
            </>
          ) : saved ? (
            <>
              <Check className="w-3 h-3 text-primary" />
              <span className="text-foreground">Saved</span>
            </>
          ) : isLocal ? (
            <>
              <Shield className="w-3 h-3 text-muted-foreground" />
              <span>Local</span>
            </>
          ) : (
            <>
              <CloudUpload className="w-3 h-3 text-muted-foreground" />
              <span>Synced</span>
            </>
          )}
        </div>
      </div>

      {/* Native Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-1 sm:px-3 md:px-5">
        <div className={cn("space-y-5 max-w-3xl pb-12 pt-1 v2-dock-scroll-pad", contentClassName)}>
          {children}

          {/* Grouped Administration Section */}
          {admin && (
            <section className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <Shield className="w-3.5 h-3.5 text-primary shrink-0" />
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {admin.isReadOnly ? 'Access' : 'Administration'}
                </h3>
              </div>

              <div className="rounded-[22px] border border-border/60 bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {admin.adminTitle || (admin.isReadOnly ? 'Read-Only Access' : 'Ownership')}
                    </p>
                    <span
                      className={cn(
                        "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                        admin.isReadOnly
                          ? "bg-muted/60 text-muted-foreground border-border/60"
                          : "bg-primary/10 text-primary border-primary/25"
                      )}
                    >
                      {admin.roleBadgeText || (admin.isReadOnly ? 'Viewer' : 'Owner')}
                    </span>
                  </div>
                  {admin.adminDescription && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {admin.adminDescription}
                    </p>
                  )}
                </div>

                {!admin.isReadOnly && (admin.onTransferClick || admin.onDeleteClick) && (
                  <div className="flex items-center gap-2 shrink-0">
                    {admin.onTransferClick && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={admin.onTransferClick}
                        className="h-9 px-3.5 rounded-xl font-semibold text-xs gap-1.5 border-border/70 flex-1 sm:flex-none"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-primary" />
                        <span>{admin.transferButtonText || 'Transfer'}</span>
                      </Button>
                    )}
                    {admin.onDeleteClick && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={admin.onDeleteClick}
                        className="h-9 px-3.5 rounded-xl font-semibold text-xs gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive flex-1 sm:flex-none"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{admin.deleteButtonText || 'Delete'}</span>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </Card>
  );
}
