'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check, CircleCheck, Clock, FileDown, FileSpreadsheet, Package,
  PackageX, Percent, Receipt, TrendingUp, X,
} from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { fmt, fmtDate, num } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { AdminDashboardData } from '@/lib/types';
import { Badge, Btn, Card, PageHead } from '@/components/ui';
import { SalesChart } from '@/components/SalesChart';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<AdminDashboardData>('/admin/dashboard');
      setData(res.data);
    } catch (e) {
      toast(extractError(e), 'red');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const decideItem = async (id: number, decision: 'APPROVED' | 'REJECTED', name: string) => {
    try {
      await api.patch(`/products/${id}/approve`, { decision });
      toast(
        decision === 'APPROVED' ? `${name} approved and now live in POS` : `${name} rejected`,
        decision === 'APPROVED' ? 'green' : 'red'
      );
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  const decideDiscount = async (id: number, decision: 'APPROVED' | 'REJECTED', pct: number) => {
    try {
      await api.patch(`/discounts/${id}/decision`, { decision });
      toast(
        `${pct}% custom discount ${decision.toLowerCase()}`,
        decision === 'APPROVED' ? 'green' : 'red'
      );
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  const downloadReport = async (format: 'pdf' | 'csv') => {
    setExporting(format);
    try {
      const res = await api.get(`/admin/reports/weekly?format=${format}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TechCore-Weekly-Report-${new Date().toISOString().slice(0, 10)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast(`Weekly ${format.toUpperCase()} report downloaded`, 'green');
    } catch (e) {
      toast(extractError(e), 'red');
    } finally {
      setExporting(null);
    }
  };

  if (!data) {
    return <div className="p-6 text-sm text-slate-400">Loading executive dashboard…</div>;
  }

  const pendingTotal = data.pendingItems.length + data.pendingDiscounts.length;
  const avgBill = data.todayBills > 0 ? Number(data.todayRevenue) / data.todayBills : 0;

  const kpis = [
    {
      label: "Today's Sales Revenue",
      value: fmt(data.todayRevenue),
      sub: `Week total ${fmt(data.weekRevenue)}`,
      icon: TrendingUp,
      tone: 'bg-blue-50 text-brand',
    },
    {
      label: 'Bills Generated Today',
      value: num(data.todayBills),
      sub: avgBill > 0 ? `Avg bill ${fmt(avgBill)}` : 'Counter open',
      icon: Receipt,
      tone: 'bg-slate-100 text-slate-600',
    },
    {
      label: 'Pending Approvals',
      value: num(pendingTotal),
      sub: `${data.pendingItems.length} items · ${data.pendingDiscounts.length} discounts`,
      icon: Clock,
      tone: 'bg-amber-50 text-amber-600',
      alert: pendingTotal > 0,
    },
    {
      label: 'Low-Stock / Open RMAs',
      value: `${data.lowStockCount} / ${data.openDamagesCount}`,
      sub: 'Owner emailed automatically',
      icon: PackageX,
      tone: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title={`Good evening, ${user?.fullName.split(' ')[0] || 'Ruwan'}`}
        sub={`Executive overview for ${fmtDate(new Date().toISOString().slice(0, 10))} · Real-time PostgreSQL ledger`}
        actions={
          <>
            <Btn
              variant="ghost"
              icon={FileSpreadsheet}
              disabled={exporting !== null}
              onClick={() => downloadReport('csv')}
            >
              {exporting === 'csv' ? 'Exporting…' : 'Export CSV'}
            </Btn>
            <Btn
              variant="dark"
              icon={FileDown}
              disabled={exporting !== null}
              onClick={() => downloadReport('pdf')}
            >
              {exporting === 'pdf' ? 'Generating PDF…' : 'Export Weekly Report (PDF)'}
            </Btn>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-4">
              <div className="flex items-start justify-between">
                <span className="text-[13px] font-medium text-slate-500">{k.label}</span>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${k.tone}`}>
                  <Icon size={16} />
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2 font-display text-2xl font-bold tabular-nums text-ink">
                {k.value}
                {k.alert && <span className="h-2 w-2 animate-pulse rounded-full bg-warn" />}
              </div>
              <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
            </Card>
          );
        })}
      </div>

      {/* Pending Approvals Queue */}
      <Card className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[15px] font-bold text-ink">Pending Approvals Queue</h2>
            <Badge tone="amber">{pendingTotal} waiting</Badge>
          </div>
          <Link href="/admin/inventory" className="text-xs font-semibold text-brand hover:text-blue-700">
            Open full inventory queue →
          </Link>
        </div>

        <div className="grid grid-cols-1 divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Pending Staff Items */}
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
              <Package size={13} /> New items from staff
            </div>
            <div className="space-y-2.5">
              {data.pendingItems.length === 0 && (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-line px-4 py-6 text-sm text-slate-400">
                  <CircleCheck size={16} className="text-ok" /> No new items waiting for approval.
                </div>
              )}
              {data.pendingItems.map((p) => (
                <div key={p.id} className="rounded-xl border border-line p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink">{p.name}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        Submitted by {p.submittedBy || 'Staff'} · <span className="font-mono">{p.sku}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold tabular-nums text-ink">{fmt(p.unitPrice)}</div>
                      <div className="text-[11px] tabular-nums text-slate-500">{p.stock} units</div>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.specs.map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Btn size="sm" variant="success" icon={Check} onClick={() => decideItem(p.id, 'APPROVED', p.shortName)}>
                      Approve
                    </Btn>
                    <Btn size="sm" variant="danger" icon={X} onClick={() => decideItem(p.id, 'REJECTED', p.shortName)}>
                      Reject
                    </Btn>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Custom Discounts */}
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
              <Percent size={13} /> Custom discount requests
            </div>
            <div className="space-y-2.5">
              {data.pendingDiscounts.length === 0 && (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-line px-4 py-6 text-sm text-slate-400">
                  <CircleCheck size={16} className="text-ok" /> No discount requests waiting.
                </div>
              )}
              {data.pendingDiscounts.map((d) => (
                <div key={d.id} className="rounded-xl border border-line p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink">
                        {d.discountPct}% Discount · {d.label} ({d.billRef})
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {d.customerName} · requested by {d.requestedBy} · {d.createdAt}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold tabular-nums text-rose-600">− {fmt(d.discountAmount)}</div>
                      <div className="text-[11px] tabular-nums text-slate-500">on {fmt(d.billSubtotal)}</div>
                    </div>
                  </div>
                  <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs leading-relaxed text-slate-600">
                    “{d.reason}”
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Btn size="sm" variant="success" icon={Check} onClick={() => decideDiscount(d.id, 'APPROVED', d.discountPct)}>
                      Approve
                    </Btn>
                    <Btn size="sm" variant="danger" icon={X} onClick={() => decideDiscount(d.id, 'REJECTED', d.discountPct)}>
                      Reject
                    </Btn>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Sales Chart & Top Moving Parts */}
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-ink">Daily Sales · Last 7 Days</h2>
            <span className="text-xs text-slate-500">
              Week total <span className="font-semibold tabular-nums text-ink">{fmt(data.weekRevenue)}</span>
            </span>
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Revenue incl. 18% VAT. Updates live whenever counter bills are completed.
          </p>
          <SalesChart data={data.dailySeries} />
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-display text-[15px] font-bold text-ink">Top-Selling Parts &amp; Spares</h2>
            <span className="text-xs text-slate-500">By volume</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-5 py-2.5">Part</th>
                  <th className="px-3 py-2.5 text-right">Units</th>
                  <th className="px-5 py-2.5 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.topParts.map((item, idx) => (
                  <tr key={item.sku}>
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-4 text-xs font-bold tabular-nums text-slate-400">{idx + 1}</span>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink">{item.name}</div>
                          <div className="font-mono text-[11px] text-slate-400">{item.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{item.units}</td>
                    <td className="px-5 py-2.5 text-right font-semibold tabular-nums text-ink">{fmt(item.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
