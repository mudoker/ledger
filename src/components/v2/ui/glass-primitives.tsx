'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Slot } from '@radix-ui/react-slot';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* GlassCard                                                                  */
/* -------------------------------------------------------------------------- */

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tier?: 'surface' | 'elevated' | 'interactive' | 'prism' | 'soft';
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ tier = 'surface', className, ...props }, ref) => {
    const tierClass = {
      surface: 'v2-glass',
      elevated: 'v2-glass-elevated',
      interactive: 'v2-glass v2-hover-lift',
      prism: 'v2-glass-prism',
      soft: 'v2-glass-soft',
    }[tier];

    return (
      <div
        ref={ref}
        className={cn(
          'v2-cq-card rounded-[26px] p-[var(--v2-card-pad)] min-w-0',
          tierClass,
          className
        )}
        {...props}
      />
    );
  }
);
GlassCard.displayName = 'GlassCard';

/* -------------------------------------------------------------------------- */
/* GlassSpecularCard                                                          */
/* -------------------------------------------------------------------------- */

export type GlassSpecularCardProps = GlassCardProps & {
  contentClassName?: string;
};

export function GlassSpecularCard({
  tier = 'prism',
  className,
  contentClassName,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: GlassSpecularCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = React.useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(-300);
  const rawY = useMotionValue(-300);
  const sheenOpacity = useMotionValue(0);

  const springX = useSpring(rawX, { stiffness: 180, damping: 24 });
  const springY = useSpring(rawY, { stiffness: 180, damping: 24 });
  const springOpacity = useSpring(sheenOpacity, { stiffness: 200, damping: 26 });

  const sheenBg = useMotionTemplate`radial-gradient(320px circle at ${springX}px ${springY}px, var(--v2-sheen-color), transparent 65%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (shouldReduceMotion || e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    rawX.set(e.clientX - rect.left);
    rawY.set(e.clientY - rect.top);
    sheenOpacity.set(1);
  };

  const handleLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    sheenOpacity.set(0);
  };

  return (
    <GlassCard
      ref={cardRef}
      tier={tier}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn('relative overflow-hidden', className)}
      {...props}
    >
      {!shouldReduceMotion && tier === 'prism' && (
        <span aria-hidden="true" className="v2-prism-shimmer" />
      )}
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background: sheenBg, opacity: springOpacity }}
        />
      )}
      <div className={cn('relative z-10', contentClassName)}>{children}</div>
    </GlassCard>
  );
}

/* -------------------------------------------------------------------------- */
/* GlassCheckDot                                                              */
/* -------------------------------------------------------------------------- */

export function GlassCheckDot({
  checked,
  className,
}: {
  checked: boolean;
  className?: string;
}) {
  if (!checked) {
    return (
      <span
        className={cn(
          'block h-5 w-5 shrink-0 rounded-full border border-[var(--v2-border-strong)]',
          className
        )}
      />
    );
  }
  return (
    <span
      className={cn(
        'v2-check-dot flex h-5 w-5 shrink-0 items-center justify-center rounded-full shadow-sm',
        className
      )}
    >
      <svg viewBox="0 0 16 16" fill="none" className="h-3 w-3" aria-hidden="true">
        <path
          d="M3.25 8.25L6.5 11.5L12.75 4.75"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* GlassButton                                                                */
/* -------------------------------------------------------------------------- */

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'platinum' | 'glass' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  asChild?: boolean;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ variant = 'glass', size = 'md', asChild = false, className, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';

    const variantClass = {
      primary: 'v2-btn-amber font-bold',
      platinum: 'v2-btn-platinum font-bold',
      glass: 'v2-glass-pill text-[var(--v2-text-primary)] font-semibold hover:bg-[var(--v2-chip-hover)]',
      ghost: 'bg-transparent text-[var(--v2-text-secondary)] font-medium hover:bg-[var(--v2-chip-bg)] hover:text-[var(--v2-text-primary)]',
      danger: 'border border-rose-500/30 bg-rose-500/12 text-rose-500 font-semibold hover:bg-rose-500/20',
    }[variant];

    const sizeClass = {
      sm: 'h-8 px-3 text-[11px] rounded-xl gap-1.5',
      md: 'h-10 px-4 text-xs rounded-2xl gap-2',
      lg: 'h-12 px-5 text-sm rounded-2xl gap-2',
      icon: 'v2-touch-target h-9 w-9 p-0 rounded-full',
    }[size];

    return (
      <Comp
        ref={ref}
        className={cn(
          'v2-pressable inline-flex items-center justify-center whitespace-nowrap cursor-pointer disabled:pointer-events-none disabled:opacity-45',
          variantClass,
          sizeClass,
          className
        )}
        {...props}
      />
    );
  }
);
GlassButton.displayName = 'GlassButton';

/* -------------------------------------------------------------------------- */
/* GlassBadge                                                                 */
/* -------------------------------------------------------------------------- */

export interface GlassBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'accent' | 'emerald' | 'rose' | 'slate';
}

export function GlassBadge({
  variant = 'default',
  className,
  ...props
}: GlassBadgeProps) {
  const variantClass = {
    default: 'border-[var(--v2-border)] bg-[var(--v2-chip-bg)] text-[var(--v2-text-secondary)]',
    accent: 'border-[var(--v2-accent-border)] bg-[var(--v2-accent-soft)] text-[var(--v2-accent)]',
    emerald: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    rose: 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400',
    slate: 'border-[var(--v2-border-strong)] bg-[var(--v2-chip-bg)] text-[var(--v2-text-primary)]',
  }[variant];

  return (
    <span
      className={cn(
        'v2-tabular inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-tight whitespace-nowrap',
        variantClass,
        className
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* GlassSegmentedControl                                                      */
/* -------------------------------------------------------------------------- */

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  badge?: number | string | null;
  icon?: React.ComponentType<{ className?: string }>;
}

export function GlassSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className,
}: {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      className={cn(
        'v2-glass relative inline-grid items-center gap-1 rounded-full p-1',
        options.length === 2 && 'grid-cols-2',
        options.length === 3 && 'grid-cols-3',
        options.length === 4 && 'grid-cols-4',
        className
      )}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const isActive = value === opt.id;
        return (
          <button
            key={opt.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(opt.id)}
            className={cn(
              'relative z-10 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold cursor-pointer select-none touch-manipulation transition-colors duration-150 active:scale-[0.97]',
              isActive
                ? 'text-[var(--v2-text-primary)]'
                : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-secondary)]'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.1 }
                    : { type: 'spring', stiffness: 460, damping: 36, mass: 0.78 }
                }
                className="absolute inset-0 -z-10 rounded-full bg-[var(--v2-active-lens)] border border-[var(--v2-active-lens-border)] shadow-[inset_0_1px_0_var(--v2-specular),0_4px_12px_-4px_rgba(0,0,0,0.3)]"
              />
            )}
            {Icon && (
              <Icon
                className={cn(
                  'h-3.5 w-3.5 shrink-0',
                  isActive ? 'text-[var(--v2-accent)]' : ''
                )}
              />
            )}
            <span className="truncate">{opt.label}</span>
            {opt.badge !== undefined && opt.badge !== null && (
              <span
                className={cn(
                  'v2-tabular text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-tight',
                  isActive
                    ? 'bg-[var(--v2-accent-soft)] text-[var(--v2-accent)]'
                    : 'bg-[var(--v2-chip-bg)] text-[var(--v2-text-muted)]'
                )}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* GlassDirectionSwap                                                         */
/* -------------------------------------------------------------------------- */

const directionVariants = {
  enter: (d: number) => ({
    opacity: 0,
    x: 18 * d,
    filter: 'blur(2px)',
  }),
  center: {
    opacity: 1,
    x: 0,
    filter: 'blur(0px)',
  },
  exit: (d: number) => ({
    opacity: 0,
    x: -12 * d,
    filter: 'blur(2px)',
  }),
};

export function GlassDirectionSwap({
  activeKey,
  direction,
  children,
  className,
}: {
  activeKey: string;
  direction: number;
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <div className={cn('relative', className)}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-x-clip', className)}>
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.div
          key={activeKey}
          custom={direction}
          variants={directionVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            opacity: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
            x: { duration: 0.24, ease: [0.23, 1, 0.32, 1] },
            filter: { duration: 0.18, ease: 'easeOut' },
          }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AnimatedNumber                                                             */
/* -------------------------------------------------------------------------- */

export function AnimatedNumber({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const motionVal = useMotionValue(value);
  const [display, setDisplay] = React.useState<number>(value);

  React.useEffect(() => {
    if (shouldReduceMotion) {
      setDisplay(value);
      motionVal.set(value);
      return;
    }
    const controls = animate(motionVal, value, {
      duration: 0.55,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, shouldReduceMotion, motionVal]);

  return <span className={cn('v2-tabular', className)}>{display}</span>;
}

/* -------------------------------------------------------------------------- */
/* GlassMetricStrip                                                           */
/* -------------------------------------------------------------------------- */

export interface MetricStripItem {
  label: string;
  value: React.ReactNode;
  detail?: string;
}

export function GlassMetricStrip({
  items,
  className,
}: {
  items: ReadonlyArray<MetricStripItem>;
  className?: string;
}) {
  return (
    <GlassCard
      tier="surface"
      className={cn(
        'v2-cq-metric grid divide-x divide-[var(--v2-border)] rounded-[22px] p-0 overflow-hidden',
        items.length === 2 && 'grid-cols-2',
        items.length === 3 && 'grid-cols-3',
        items.length === 4 && 'grid-cols-4',
        className
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0 px-3 py-3 sm:px-4 sm:py-3.5 text-center sm:text-left">
          <p className="truncate text-[10px] font-medium text-[var(--v2-text-muted)]">
            {item.label}
          </p>
          <div className="v2-cq-metric-val v2-tabular mt-1 truncate font-bold tracking-tight text-[var(--v2-text-primary)]">
            {typeof item.value === 'number' ? <AnimatedNumber value={item.value} /> : item.value}
          </div>
          {item.detail ? (
            <p className="mt-1 truncate text-[10px] text-[var(--v2-text-secondary)]">
              {item.detail}
            </p>
          ) : null}
        </div>
      ))}
    </GlassCard>
  );
}

/* -------------------------------------------------------------------------- */
/* GlassEmptyState                                                            */
/* -------------------------------------------------------------------------- */

export function GlassEmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <GlassCard
      tier="soft"
      className={cn(
        'flex flex-col items-center justify-center rounded-[26px] border border-dashed border-[var(--v2-border-strong)] px-5 py-8 sm:py-10 text-center',
        className
      )}
    >
      <div className="v2-emblem flex h-12 w-12 items-center justify-center rounded-2xl mb-3">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-[var(--v2-text-primary)]">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-[var(--v2-text-secondary)] leading-relaxed">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </GlassCard>
  );
}

/* -------------------------------------------------------------------------- */
/* GlassSheet — draggable bottom sheet                                        */
/* -------------------------------------------------------------------------- */

export function GlassSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = React.useState(false);
  const y = useMotionValue(0);
  const backdropOpacity = useTransform(y, [0, 320], [1, 0]);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    y.set(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onOpenChange, y]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          data-v2-sheet="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ opacity: backdropOpacity }}
            onClick={() => onOpenChange(false)}
            className="absolute inset-0 bg-black/58 backdrop-blur-sm"
          />

          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.92, y: '100%' }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.85, y: '100%' }}
            transition={
              shouldReduceMotion
                ? { duration: 0.14 }
                : { duration: 0.36, ease: [0.32, 0.72, 0, 1] }
            }
            drag={shouldReduceMotion ? false : 'y'}
            dragConstraints={{ top: 0 }}
            dragElastic={0.18}
            dragMomentum={false}
            dragListener={false}
            style={{ y }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 480) {
                onOpenChange(false);
              } else {
                animate(y, 0, {
                  type: 'spring',
                  duration: 0.42,
                  bounce: 0.18,
                  velocity: info.velocity.y,
                });
              }
            }}
            className={cn(
              'v2-glass-sheet relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-[32px] sm:max-w-lg sm:rounded-[30px] overflow-hidden',
              className
            )}
          >
            <div
              className="shrink-0 touch-pan-x px-5 pt-2.5 pb-3 select-none"
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button, a, input')) return;
                const startY = e.clientY;
                const startTime = Date.now();
                let dragging = false;

                const onMove = (ev: PointerEvent) => {
                  const dy = ev.clientY - startY;
                  if (dy > 4) dragging = true;
                  if (dragging) {
                    y.set(dy < 0 ? dy * 0.18 : dy);
                  }
                };
                const onUp = (ev: PointerEvent) => {
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                  if (!dragging) return;
                  const dy = ev.clientY - startY;
                  const dt = Math.max(Date.now() - startTime, 1);
                  const vel = (dy / dt) * 1000;
                  if (dy > 110 || vel > 480) {
                    onOpenChange(false);
                  } else {
                    animate(y, 0, {
                      type: 'spring',
                      duration: 0.42,
                      bounce: 0.18,
                      velocity: vel,
                    });
                  }
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--v2-border-strong)] sm:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {title ? (
                    <h2 className="text-base font-bold tracking-tight text-[var(--v2-text-primary)] sm:text-lg">
                      {title}
                    </h2>
                  ) : null}
                  {description ? (
                    <p className="mt-0.5 text-xs text-[var(--v2-text-secondary)]">
                      {description}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close"
                  className="v2-touch-target v2-pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--v2-chip-bg)] text-[var(--v2-text-secondary)] hover:text-[var(--v2-text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] pt-1">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* -------------------------------------------------------------------------- */
/* GlassHoldButton                                                            */
/* -------------------------------------------------------------------------- */

export function GlassHoldButton({
  onConfirm,
  label,
  holdingLabel = 'Keep holding...',
  durationMs = 1100,
  icon,
  disabled = false,
  className,
}: {
  onConfirm: () => void;
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const [holding, setHolding] = React.useState(false);
  const timerRef = React.useRef<number | null>(null);

  const cancelHold = React.useCallback(() => {
    setHolding(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startHold = React.useCallback(() => {
    if (disabled) return;
    setHolding(true);
    timerRef.current = window.setTimeout(() => {
      setHolding(false);
      onConfirm();
    }, durationMs);
  }, [disabled, durationMs, onConfirm]);

  React.useEffect(() => () => cancelHold(), [cancelHold]);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className={cn(
        'v2-pressable relative inline-flex h-10 items-center justify-center gap-2 overflow-hidden rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-500 cursor-pointer disabled:opacity-45 disabled:pointer-events-none select-none touch-manipulation',
        className
      )}
    >
      <span
        aria-hidden="true"
        style={{
          transform: holding ? 'scaleX(1)' : 'scaleX(0)',
          transitionDuration: holding ? `${durationMs}ms` : '180ms',
          transitionTimingFunction: holding ? 'linear' : 'cubic-bezier(0.23, 1, 0.32, 1)',
        }}
        className="absolute inset-0 origin-left bg-rose-500/25 transition-transform"
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {icon}
        {holding ? holdingLabel : label}
      </span>
    </button>
  );
}
