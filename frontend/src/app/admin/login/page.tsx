'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, BarChart3, CheckCircle2, Cpu, Eye, EyeOff, KeyRound,
  LoaderCircle, Mail, ShieldCheck, TriangleAlert, Users,
} from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { cx } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { User } from '@/lib/types';
import { CircuitPattern, inputCls } from '@/components/ui';

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginSession } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('ruwan@techcore.lk');
  const [password, setPassword] = useState('techcore123');
  const [showPw, setShowPw] = useState(false);
  const [mode, setMode] = useState<'owner' | 'pos'>('owner');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ pendingApprovals: 4, lowStockAlerts: 5 });

  useEffect(() => {
    api
      .get('/public/portal-stats')
      .then((res) => setStats((prev) => ({ ...prev, ...res.data })))
      .catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/login', {
        email,
        password,
        portal: 'admin',
        workspaceMode: mode,
      });
      loginSession(res.data.token, res.data.user, 1);
      toast(`Welcome back, ${res.data.user.fullName.split(' ')[0]}. Signed in as Admin.`, 'blue');
      router.push(mode === 'pos' ? '/admin/pos' : '/admin/dashboard');
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left Owner Brand Panel — Matches Figma Admin 01 */}
      <section className="relative hidden w-[48%] max-w-[700px] flex-col overflow-hidden bg-[#091020] p-10 text-white lg:flex xl:p-14">
        <CircuitPattern />
        <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-ink">
            <Cpu size={21} strokeWidth={2.3} />
          </div>
          <div className="flex items-center gap-2.5">
            <span className="font-display text-lg font-bold">TechCore</span>
            <span className="h-4 w-px bg-slate-700" />
            <span className="text-sm text-slate-400">Unity Plaza</span>
          </div>
        </div>

        <div className="relative my-auto max-w-md py-12">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            OWNER &amp; BACK-OFFICE PORTAL
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight xl:text-[44px]">
            Govern margins.
            <br />
            <span className="text-amber-400">Zero blind spots.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Executive control plane for approvals, real-time sales, supplier RMAs, and team access.
          </p>

          <ul className="mt-8 space-y-3.5 text-sm font-medium text-slate-200">
            {[
              { icon: CheckCircle2, text: 'Approve staff items & custom discounts' },
              { icon: BarChart3, text: 'Audit daily sales & export weekly reports' },
              { icon: Users, text: 'Manage team roles & automated reorder alerts' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-amber-400">
                  <Icon size={16} />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-2xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur">
          <div className="mb-2.5 flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Live Governance Queue
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] text-slate-500">Pending approvals</div>
              <div className="mt-0.5 font-display text-sm font-bold tabular-nums text-amber-300">
                {stats.pendingApprovals} waiting
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Low-stock alerts</div>
              <div className="mt-0.5 font-display text-sm font-bold tabular-nums text-rose-300">
                {stats.lowStockAlerts} SKUs low
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Right Owner Sign-In Form */}
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-6 pt-5">
          <Link href="/" className="text-xs font-semibold text-slate-400 hover:text-ink">
            ← Portal selector
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            <ShieldCheck size={13} />
            Admin Portal
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-[400px]">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">Admin / Owner Sign In</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Restricted to authorized TechCore administrators and owners.
            </p>

            <form onSubmit={submit} className="mt-7 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600" htmlFor="admin-email">
                  Owner email
                </label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(''); }}
                    placeholder="ruwan@techcore.lk"
                    className={cx(inputCls, 'h-11 pl-10')}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600" htmlFor="admin-pw">
                  Password
                </label>
                <div className="relative">
                  <KeyRound size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-pw"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                    className={cx(inputCls, 'h-11 pl-10 pr-11')}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-slate-700"
                    aria-label="Toggle password"
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-600">Workspace mode</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {([
                    ['owner', 'Owner Portal', 'Dashboard & Approvals'],
                    ['pos', 'POS Override', 'Instant Owner Discount'],
                  ] as const).map(([val, title, sub]) => (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setMode(val)}
                      className={cx(
                        'flex items-start justify-between rounded-xl border p-3 text-left transition-all',
                        mode === val ? 'border-amber-400 bg-amber-50/60 ring-1 ring-amber-400' : 'border-line hover:border-slate-300'
                      )}
                    >
                      <div>
                        <div className="text-sm font-semibold text-ink">{title}</div>
                        <div className="text-[11px] text-slate-500">{sub}</div>
                      </div>
                      <span
                        className={cx(
                          'mt-0.5 flex h-4 w-4 items-center justify-center rounded-full border',
                          mode === val ? 'border-amber-500' : 'border-slate-300'
                        )}
                      >
                        {mode === val && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
                  <TriangleAlert size={15} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:bg-slate-300"
              >
                {loading ? <LoaderCircle size={17} className="animate-spin" /> : <>Sign in to Admin Portal <ArrowRight size={16} /></>}
              </button>
            </form>

            <div className="mt-6 rounded-xl border border-dashed border-line bg-slate-50 p-3 text-xs text-slate-500">
              <div className="mb-1 font-semibold text-slate-700">Demo Admin Accounts (password: <span className="font-mono">techcore123</span>)</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <button type="button" onClick={() => setEmail('ruwan@techcore.lk')} className="font-mono hover:text-brand">ruwan@techcore.lk</button>
                <button type="button" onClick={() => setEmail('accounts@techcore.lk')} className="font-mono hover:text-brand">accounts@techcore.lk</button>
              </div>
              <div className="mt-2 border-t border-line pt-2">
                Counter staff?{' '}
                <Link href="/staff/login" className="font-semibold text-brand hover:underline">
                  Sign in to Staff Counter POS →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-line px-6 py-3.5 text-[11px] text-slate-400">
          <span>Role-based JWT audit logging enabled</span>
          <span>TechCore · Colombo 04</span>
        </div>
      </section>
    </div>
  );
}
