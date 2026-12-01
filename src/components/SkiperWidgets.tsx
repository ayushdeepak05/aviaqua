import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useMotionTemplate, useReducedMotion } from 'motion/react';
import type { ParameterStatus } from '../utils/waterLogic';

/**
 * Skiper-style animated spring counter with tabular numerals.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  className = '',
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const start = prevRef.current;
    const diff = value - start;
    if (Math.abs(diff) < 0.0001) {
      setDisplay(value);
      return;
    }

    const durationMs = 280;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + diff * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  return (
    <span className={`tabular-nums font-mono ${className}`}>
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/**
 * Skiper-style cursor-following radial spotlight surface card.
 */
export function SpotlightCard({
  children,
  className = '',
  accent = 'sky',
}: {
  children: React.ReactNode;
  className?: string;
  accent?: 'sky' | 'green' | 'amber' | 'rose';
}) {
  const prefersReduced = useReducedMotion();
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 30 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 30 });

  const glowColor =
    accent === 'green'
      ? 'rgba(22, 163, 74, 0.11)'
      : accent === 'amber'
        ? 'rgba(217, 119, 6, 0.12)'
        : accent === 'rose'
          ? 'rgba(220, 38, 38, 0.13)'
          : 'rgba(14, 165, 233, 0.12)';

  const background = useMotionTemplate`radial-gradient(380px circle at ${smoothX}px ${smoothY}px, ${glowColor}, transparent 75%)`;

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  function handleMouseLeave() {
    mouseX.set(-300);
    mouseY.set(-300);
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0F1A22] transition-transform duration-200 ease-out hover:-translate-y-0.5 ${className}`}
    >
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * Animated radial semi-arc gauge for pH, TDS, and Temperature.
 */
export function RadialGauge({
  label,
  value,
  unit,
  decimals = 1,
  minScale,
  maxScale,
  idealMin,
  idealMax,
  status,
}: {
  label: string;
  value: number | null;
  unit: string;
  decimals?: number;
  minScale: number;
  maxScale: number;
  idealMin: number | null;
  idealMax: number | null;
  status: ParameterStatus;
}) {
  const prefersReduced = useReducedMotion();
  const radius = 44;
  const circumference = Math.PI * radius; // semi-circle arc length (~138.23)

  const clampRatio = (v: number) =>
    Math.min(1, Math.max(0, (v - minScale) / (maxScale - minScale)));

  const valueRatio = value !== null ? clampRatio(value) : 0;
  const strokeDashoffset = circumference * (1 - valueRatio);

  const hasSafeBand = idealMin !== null && idealMax !== null;
  const safeStartRatio = hasSafeBand ? clampRatio(idealMin as number) : 0;
  const safeEndRatio = hasSafeBand ? clampRatio(idealMax as number) : 0;
  const safeArcLength = Math.max(0, safeEndRatio - safeStartRatio) * circumference;

  const strokeColor =
    status === 'alert'
      ? '#DC2626'
      : status === 'warning'
        ? '#D97706'
        : status === 'normal'
          ? '#16A34A'
          : '#0284C7';

  const statusText =
    status === 'alert'
      ? 'Alert'
      : status === 'warning'
        ? 'Near edge'
        : status === 'normal'
          ? 'In range'
          : 'Unset';

  const statusTextClass =
    status === 'alert'
      ? 'text-rose-700 dark:text-rose-400'
      : status === 'warning'
        ? 'text-amber-700 dark:text-amber-400'
        : status === 'normal'
          ? 'text-emerald-700 dark:text-emerald-400'
          : 'text-slate-500 dark:text-slate-400';

  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 px-3 py-3">
      <div className="w-full flex items-center justify-between gap-1 text-xs mb-1">
        <span className="font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">{label}</span>
        <span className={`font-medium whitespace-nowrap shrink-0 ${statusTextClass}`}>{statusText}</span>
      </div>

      <div className="relative w-28 h-16 flex items-end justify-center">
        <svg viewBox="0 0 110 62" className="w-full h-full overflow-visible" aria-hidden="true">
          {/* Background track */}
          <path
            d="M 11 54 A 44 44 0 0 1 99 54"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            className="text-slate-200 dark:text-slate-800"
          />

          {/* Safe species band overlay */}
          {hasSafeBand && (
            <path
              d="M 11 54 A 44 44 0 0 1 99 54"
              fill="none"
              stroke="rgba(22, 163, 74, 0.25)"
              strokeWidth="10"
              strokeDasharray={`${safeArcLength} ${circumference}`}
              strokeDashoffset={-safeStartRatio * circumference}
            />
          )}

          {/* Active value arc */}
          {value !== null && (
            <motion.path
              d="M 11 54 A 44 44 0 0 1 99 54"
              fill="none"
              stroke={strokeColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={prefersReduced ? false : { strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: prefersReduced ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            />
          )}
        </svg>

        <div className="absolute bottom-0 text-center leading-none">
          {value !== null ? (
            <div className="text-lg font-bold text-slate-900 dark:text-white">
              <AnimatedNumber value={value} decimals={decimals} />
              <span className="ml-0.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                {unit}
              </span>
            </div>
          ) : (
            <span className="text-sm font-mono text-slate-400">--</span>
          )}
        </div>
      </div>

      <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
        {hasSafeBand ? `Target: ${idealMin}–${idealMax}${unit}` : 'Set range in Species'}
      </div>
    </div>
  );
}

/**
 * Subtle floating water-drop and leaf silhouettes in the backdrop.
 */
export function AmbientNatureBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      <div className="absolute -top-28 -right-24 w-96 h-96 rounded-full bg-sky-200/35 dark:bg-sky-900/15 blur-3xl" />
      <div className="absolute top-1/3 -left-24 w-80 h-80 rounded-full bg-emerald-200/30 dark:bg-emerald-900/15 blur-3xl" />

      {/* Water droplet silhouette */}
      <svg
        viewBox="0 0 64 80"
        className="animate-float-slow absolute top-28 right-[8%] w-12 h-14 text-sky-500/10 dark:text-sky-400/10"
        fill="currentColor"
      >
        <path d="M32 4C32 4 8 34 8 50a24 24 0 0 0 48 0C56 34 32 4 32 4z" />
      </svg>

      {/* Feather / leaf silhouette */}
      <svg
        viewBox="0 0 80 80"
        className="animate-float-slow absolute bottom-20 left-[6%] w-16 h-16 text-emerald-600/10 dark:text-emerald-400/10"
        style={{ animationDelay: '-4s' }}
        fill="currentColor"
      >
        <path d="M68 12C40 12 16 32 12 64c24-2 48-20 56-52zm-44 44c8-12 20-24 34-32-12 12-22 22-34 32z" />
      </svg>
    </div>
  );
}
