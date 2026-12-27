'use client';

import * as React from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { cn } from '@/lib/utils';

const playedBlurTexts = new Set<string>();

export function BlurText({
  text,
  className,
  delayOffset = 0,
}: {
  text: string;
  className?: string;
  delayOffset?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [skipAnimation] = React.useState(() => playedBlurTexts.has(text));
  const words = React.useMemo(() => text.split(' '), [text]);

  React.useEffect(() => {
    playedBlurTexts.add(text);
  }, [text]);

  if (shouldReduceMotion || skipAnimation) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={cn('inline-flex flex-wrap gap-x-[0.26em]', className)}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, filter: 'blur(6px)', y: 6 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{
            duration: 0.28,
            delay: delayOffset + Math.min(idx, 5) * 0.035,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

export function MagneticWrap({
  children,
  strength = 0.14,
  className,
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 20, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 260, damping: 20, mass: 0.5 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const clamp = (v: number) => Math.max(-4, Math.min(4, v));
    x.set(clamp(dx * strength));
    y.set(clamp(dy * strength));
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={shouldReduceMotion ? undefined : { x: sx, y: sy }}
      className={cn('inline-flex', className)}
    >
      {children}
    </motion.div>
  );
}

export function DockIconPop({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <span className="inline-flex">{children}</span>;
  }

  return (
    <motion.span
      animate={active ? { scale: [1, 1.13, 1] } : { scale: 1 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      className="inline-flex"
    >
      {children}
    </motion.span>
  );
}
