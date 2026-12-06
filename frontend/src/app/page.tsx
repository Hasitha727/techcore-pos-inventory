import Link from 'next/link';
import { ArrowRight, Cpu, ShieldCheck, ShoppingCart } from 'lucide-react';
import { CircuitPattern } from '@/components/ui';

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-ink p-6 text-white">
      <CircuitPattern />
      <div className="relative z-10 w-full max-w-2xl text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand shadow-lg shadow-blue-600/30">
          <Cpu size={28} strokeWidth={2.3} />
        </div>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
          Unity Plaza · Colombo 04 · v2.4.0
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          TechCore POS &amp; Inventory
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
          Computer hardware counter POS, real-time PC component compatibility engine, paperless serial warranty ledger, and owner governance portal.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 text-left sm:grid-cols-2">
          <Link
            href="/staff/login"
            className="group rounded-2xl border border-slate-700 bg-slate-900/80 p-6 transition-all hover:border-brand hover:bg-slate-800/80"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white">
              <ShoppingCart size={20} />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">Staff Counter Portal</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              POS billing, compatibility checks, serial capture, warranty lookup, reorders &amp; shift notes.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 group-hover:translate-x-0.5 transition-transform">
              Open Staff Sign In <ArrowRight size={14} />
            </div>
          </Link>

          <Link
            href="/admin/login"
            className="group rounded-2xl border border-slate-700 bg-slate-900/80 p-6 transition-all hover:border-amber-400 hover:bg-slate-800/80"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-ink">
              <ShieldCheck size={20} />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">Admin / Owner Portal</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Approve staff items &amp; discounts, view daily sales analytics, export weekly PDF/CSV reports &amp; manage team users.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 group-hover:translate-x-0.5 transition-transform">
              Open Admin Sign In <ArrowRight size={14} />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
