'use client';

import React, { useEffect } from 'react';
import {
  Cpu, CircuitBoard, MemoryStick, Monitor, HardDrive, Zap, Wrench,
  LayoutGrid, Box, TriangleAlert, X, type LucideIcon,
} from 'lucide-react';
import { cx, isLowStock } from '@/lib/format';

export const inputCls =
  'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-4 focus:ring-blue-600/10';

export const CAT_ICON: Record<string, LucideIcon> = {
  All: LayoutGrid,
  CPUs: Cpu,
  Motherboards: CircuitBoard,
  RAM: MemoryStick,
  GPUs: Monitor,
  Storage: HardDrive,
  PSUs: Zap,
  Cases: Box,
  'Spare Parts': Wrench,
};

export const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/25',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  navy: 'bg-ink text-white ring-ink',
} as const;

export type Tone = keyof typeof TONES;

export function Badge({
  tone = 'slate',
  icon: Icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
        TONES[tone],
        className
      )}
    >
      {Icon && <Icon size={12} strokeWidth={2.4} />}
      {children}
    </span>
  );
}

export function Btn({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'dark' | 'ghost' | 'subtle' | 'success' | 'danger' | 'warn';
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon;
}) {
  const variants = {
    primary: 'bg-brand text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 disabled:bg-slate-300 disabled:shadow-none',
    dark: 'bg-ink text-white hover:bg-slate-800 disabled:bg-slate-300',
    ghost: 'bg-white text-slate-700 ring-1 ring-inset ring-line hover:bg-slate-50 disabled:text-slate-400',
    subtle: 'text-slate-600 hover:bg-slate-100',
    success: 'bg-ok text-white hover:bg-emerald-600',
    danger: 'bg-white text-rose-600 ring-1 ring-inset ring-rose-200 hover:bg-rose-50',
    warn: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-300 hover:bg-amber-100',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-10 px-4 text-sm gap-2',
    lg: 'h-12 px-5 text-[15px] gap-2',
  };
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center rounded-lg font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 16} strokeWidth={2.2} />}
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cx('rounded-xl border border-line bg-white', className)}>{children}</div>;
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={onClose}
    >
      <div
        className={cx(
          'flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        )}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h3 className="font-display text-base font-bold text-ink">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-slate-50/60 px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function PageHead({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StockBadge({ p }: { p: { stock: number; reorderLevel: number } }) {
  if (p.stock === 0) return <Badge tone="red">Out of stock</Badge>;
  if (isLowStock(p)) return <Badge tone="red" icon={TriangleAlert}>{p.stock} left</Badge>;
  return <Badge tone="green">{p.stock} in stock</Badge>;
}

export function Avatar({
  name,
  size = 'md',
  tone = 'slate',
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'slate' | 'blue' | 'navy' | 'amber';
}) {
  const initials = (name || 'U')
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold',
        size === 'sm' ? 'h-7 w-7 text-[10px]' : size === 'lg' ? 'h-12 w-12 text-sm' : 'h-9 w-9 text-xs',
        tone === 'blue' && 'bg-blue-100 text-blue-700',
        tone === 'navy' && 'bg-ink text-white',
        tone === 'amber' && 'bg-amber-400 text-ink',
        tone === 'slate' && 'bg-slate-200 text-slate-700'
      )}
    >
      {initials}
    </span>
  );
}

export function CircuitPattern() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <pattern id="trace" width="120" height="120" patternUnits="userSpaceOnUse">
          <path
            d="M0 30h40l10 10h30M60 0v20l10 10v40M120 90H90l-10-10H50M20 120v-30l10-10h20M90 120V100l10-10"
            fill="none"
            stroke="#334155"
            strokeWidth="1"
          />
          <circle cx="80" cy="40" r="2.5" fill="#334155" />
          <circle cx="70" cy="70" r="2.5" fill="#334155" />
          <circle cx="50" cy="80" r="2.5" fill="#334155" />
          <circle cx="100" cy="90" r="2.5" fill="#2563EB" fillOpacity="0.7" />
        </pattern>
        <radialGradient id="fade" cx="30%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="fadeMask">
          <rect width="100%" height="100%" fill="url(#fade)" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="url(#trace)" mask="url(#fadeMask)" />
    </svg>
  );
}
