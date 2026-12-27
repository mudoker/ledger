'use client';

import React, { useEffect } from 'react';
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { Toaster } from 'sonner';
import { AuroraMesh, type V2BackdropView } from '@/components/v2/effects/aurora-mesh';
import { DockIconPop } from '@/components/v2/effects/v2-motion';
import { cn } from '@/lib/utils';

export function V2Shell({
  view,
  children,
  className,
}: {
  view: V2BackdropView;
  children: React.ReactNode;
  className?: string;
}) {
  useEffect(() => {
    document.documentElement.classList.add('v2-theme-active');
    return () => {
      document.documentElement.classList.remove('v2-theme-active');
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn('v2-root flex flex-col', className)}>
        <AuroraMesh view={view} />
        <Toaster
          position="top-center"
          offset="calc(env(safe-area-inset-top, 0px) + 56px)"
          toastOptions={{
            unstyled: true,
            className: 'v2-sonner-toast flex items-center gap-2 whitespace-nowrap mx-auto',
          }}
        />
        <div className="relative z-10 flex flex-1 flex-col min-h-0">{children}</div>
      </div>
    </MotionConfig>
  );
}

/**
 * Seamless scroll-aware top bar (100% transparent at scrollY = 0).
 * Frosted chrome fades in smoothly as the user scrolls past the top title.
 */
export function V2ScrollTopBar({
  left,
  centerTitle,
  right,
  className,
}: {
  left: React.ReactNode;
  centerTitle?: string;
  right?: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const chromeAlpha = useTransform(scrollY, [10, 48], [0, 1]);
  const titleOpacity = useTransform(scrollY, [18, 52], [0, 1]);
  const titleY = useTransform(scrollY, [18, 52], [6, 0]);

  return (
    <header
      className={cn(
        'v2-topbar sticky top-0 z-40 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-6 pb-3 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)]',
        className
      )}
    >
      <motion.span
        aria-hidden="true"
        style={{ opacity: chromeAlpha }}
        className="v2-topbar-chrome pointer-events-none absolute inset-0 -z-10"
      />
      <div className="flex items-center justify-start gap-2 min-w-0">{left}</div>
      <div className="flex items-center justify-center min-w-0">
        {centerTitle ? (
          <motion.span
            style={
              shouldReduceMotion
                ? { opacity: titleOpacity }
                : { opacity: titleOpacity, y: titleY }
            }
            className="truncate max-w-[160px] xs:max-w-[200px] text-[13px] font-semibold tracking-tight text-[var(--v2-text-primary)]"
          >
            {centerTitle}
          </motion.span>
        ) : null}
      </div>
      <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0">{right}</div>
    </header>
  );
}

export interface V2DockItem<T extends string = string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: number | string | null;
  onClick?: () => void;
}

/**
 * VisionOS floating frosted glass bottom dock capsule.
 */
export function V2FloatingDock<T extends string = string>({
  items,
  activeId,
  onChange,
  layoutId = 'v2-bottom-dock',
  desktopHidden = true,
  className,
}: {
  items: V2DockItem<T>[];
  activeId: T;
  onChange?: (id: T) => void;
  layoutId?: string;
  desktopHidden?: boolean;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const springTransition = shouldReduceMotion
    ? { duration: 0.1 }
    : { type: 'spring' as const, stiffness: 460, damping: 36, mass: 0.78 };

  return (
    <>
      <div
        aria-hidden="true"
        className={cn(
          'v2-bottom-fade pointer-events-none fixed bottom-0 left-0 right-0 z-40 h-24 [html[data-keyboard-open="true"]_&]:hidden',
          desktopHidden && 'md:hidden'
        )}
      />
      <nav
        aria-label="Mobile Navigation"
        className={cn(
          'fixed bottom-[calc(env(safe-area-inset-bottom,0px)+0.7rem)] left-3 right-3 z-50 mx-auto max-w-[420px] [html[data-keyboard-open="true"]_&]:hidden',
          desktopHidden && 'md:hidden',
          className
        )}
      >
        <div className="v2-glass-dock flex items-center justify-between gap-0.5 rounded-full p-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeId;
            const showBadge =
              item.badge !== undefined &&
              item.badge !== null &&
              (typeof item.badge === 'number' ? item.badge > 0 : Boolean(item.badge));

            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  item.onClick?.();
                  onChange?.(item.id);
                }}
                className={cn(
                  'relative z-10 flex min-h-[46px] flex-1 flex-col items-center justify-center rounded-full px-1 py-1 touch-manipulation select-none cursor-pointer transition-colors duration-150 active:scale-[0.94]',
                  isActive
                    ? 'text-[var(--v2-text-primary)]'
                    : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-secondary)]'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId={`${layoutId}-pill`}
                    transition={springTransition}
                    className="v2-dock-lens absolute inset-0 -z-10 rounded-full"
                  />
                )}
                <div className="relative flex items-center justify-center">
                  <DockIconPop active={isActive}>
                    <Icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0 transition-colors duration-150',
                        isActive ? 'text-[var(--v2-text-primary)]' : ''
                      )}
                      strokeWidth={isActive ? 2.2 : 1.7}
                    />
                  </DockIconPop>
                  {showBadge && (
                    <span
                      className={cn(
                        'v2-tabular absolute -top-2 -right-3 text-[8.5px] font-bold h-4 min-w-4 px-1 rounded-full flex items-center justify-center border shadow-sm',
                        isActive
                          ? 'bg-[var(--v2-accent)] text-[var(--v2-accent-ink)] border-transparent'
                          : 'bg-[var(--v2-surface-solid)] text-[var(--v2-text-primary)] border-[var(--v2-border-strong)]'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    'mt-0.5 text-[9.5px] leading-tight tracking-tight',
                    isActive
                      ? 'font-semibold text-[var(--v2-text-primary)]'
                      : 'font-medium'
                  )}
                >
                  {item.label}
                </span>
                {isActive && (
                  <motion.span
                    layoutId={`${layoutId}-dot`}
                    transition={springTransition}
                    className="mt-0.5 h-[2.5px] w-3 rounded-full bg-[var(--v2-accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
