'use client';

import { Layers } from 'lucide-react';
import { useAppSettingsStore, type UiVersion } from '@/store/useAppSettingsStore';
import { cn } from '@/lib/utils';

export interface UiVersionSwitcherProps {
  compact?: boolean;
  variant?: 'v1' | 'v2';
  className?: string;
  onSwitch?: (nextVersion: UiVersion) => void;
}

export function UiVersionSwitcher({
  compact = false,
  variant,
  className,
  onSwitch,
}: UiVersionSwitcherProps) {
  const { uiVersion, setUiVersion } = useAppSettingsStore();
  const activeVariant = variant ?? uiVersion;
  const nextVersion: UiVersion = uiVersion === 'v2' ? 'v1' : 'v2';

  const handleToggle = () => {
    setUiVersion(nextVersion);
    onSwitch?.(nextVersion);
  };

  if (activeVariant === 'v2') {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={nextVersion === 'v1' ? 'Switch to Classic v1 UI' : 'Switch to Liquid Glass v2 UI'}
        aria-label={nextVersion === 'v1' ? 'Switch to Classic v1 UI' : 'Switch to Liquid Glass v2 UI'}
        className={cn(
          'v2-glass-pill v2-pressable v2-touch-target inline-flex items-center justify-center gap-1.5 rounded-full font-semibold text-[var(--v2-text-primary)] hover:bg-[var(--v2-chip-hover)] cursor-pointer shrink-0',
          compact ? 'h-8 px-2.5 text-[11px]' : 'h-9 px-3.5 text-xs',
          className
        )}
      >
        <Layers className="h-3.5 w-3.5 text-[var(--v2-accent)] shrink-0" />
        <span>{compact ? nextVersion : nextVersion === 'v1' ? 'Classic v1' : 'Glass v2'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={nextVersion === 'v2' ? 'Switch to Liquid Glass v2 UI' : 'Switch to Classic v1 UI'}
      aria-label={nextVersion === 'v2' ? 'Switch to Liquid Glass v2 UI' : 'Switch to Classic v1 UI'}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-xl border border-foreground/15 bg-background/80 hover:bg-foreground/5 text-foreground font-bold transition-all active:scale-95 cursor-pointer shrink-0',
        compact ? 'h-8 sm:h-9 px-2.5 text-[11px]' : 'h-9 px-3.5 text-xs',
        className
      )}
    >
      <Layers className="h-3.5 w-3.5 text-primary shrink-0" />
      <span>{compact ? nextVersion : nextVersion === 'v2' ? 'Glass v2' : 'Classic v1'}</span>
    </button>
  );
}
