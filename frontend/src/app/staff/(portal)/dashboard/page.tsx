'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Clock, FileText, PackagePlus, Receipt, ShieldCheck, ShoppingCart,
  StickyNote, Store, TrendingUp,
} from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { fmt, fmtDate, num } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Bill } from '@/lib/types';
import { Badge, Btn, Card, PageHead } from '@/components/ui';
import { InvoiceModal } from '@/components/InvoiceModal';
import { ItemModal } from '@/components/ItemModal';

export default function StaffDashboardPage() {
  const { user, counterTerminal } = useAuth();
  const { toast } = useToast();

  const [data, setData] = useState<{
    myBillsToday: number;
    myCounterSalesToday: number;
    myPendingItems: number;
    recentBills: Bill[];
  }>({ myBillsToday: 0, myCounterSalesToday: 0, myPendingItems: 0, recentBills: [] });

  const [viewBill, setViewBill] = useState<Bill | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);

  const load = () => {
    api
      .get('/pos/bills/my-recent')
      .then((res) => setData(res.data))
      .catch((e) => toast(extractError(e), 'red'));
  };

  useEffect(() => {
    load();
  }, []);

  const kpis = [
    { label: 'My Bills Today', value: num(data.myBillsToday), sub: `Counter ${counterTerminal}`, icon: Receipt, tone: 'bg-blue-50 text-brand' },
    { label: 'My Counter Sales', value: fmt(data.myCounterSalesToday), sub: 'Incl. 18% VAT', icon: TrendingUp, tone: 'bg-emerald-50 text-ok' },
    { label: 'My Pending Items', value: num(data.myPendingItems), sub: 'Waiting owner approval', icon: Clock, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Active Shift', value: `Counter ${counterTerminal}`, sub: '08:30 AM – 07:30 PM', icon: Store, tone: 'bg-slate-100 text-slate-600' },
  ];

  const quickActions = [
    { href: '/staff/pos', title: 'Open POS Billing', desc: 'Scan barcodes, check PC compatibility & bill', icon: ShoppingCart, color: 'bg-brand text-white' },
    { onClick: () => setSubmitOpen(true), title: 'Submit New Item', desc: 'Propose new hardware for owner approval', icon: PackagePlus, color: 'bg-amber-50 text-amber-700' },
    { href: '/staff/customers', title: 'Warranty Lookup', desc: 'Instant serial & phone warranty check', icon: ShieldCheck, color: 'bg-emerald-50 text-emerald-700' },
    { href: '/staff/ops', title: 'Post Shift Note', desc: 'Log handover notes or defective units', icon: StickyNote, color: 'bg-slate-100 text-slate-700' },
  ];

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title={`Good shift, ${user?.fullName.split(' ')[0] || 'Staff'}`}
        sub={`Counter ${counterTerminal} · Unity Plaza · ${fmtDate(new Date().toISOString().slice(0, 10))}`}
        actions={
          <Link href="/staff/pos">
            <Btn icon={ShoppingCart}>Open POS Billing</Btn>
          </Link>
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
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-ink">{k.value}</div>
              <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
            </Card>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {quickActions.map((qa) => {
          const Icon = qa.icon;
          const inner = (
            <Card className="flex h-full items-start gap-3.5 p-4 transition-all hover:border-brand/50 hover:shadow-sm">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${qa.color}`}>
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-ink">{qa.title}</div>
                <div className="mt-0.5 text-xs leading-snug text-slate-500">{qa.desc}</div>
              </div>
            </Card>
          );
          return qa.href ? (
            <Link key={qa.title} href={qa.href}>
              {inner}
            </Link>
          ) : (
            <button key={qa.title} onClick={qa.onClick} className="text-left">
              {inner}
            </button>
          );
        })}
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="font-display text-[15px] font-bold text-ink">My Recent Counter Bills</h2>
          <span className="text-xs text-slate-500">{data.recentBills.length} bills</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-line bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                <th className="px-5 py-2.5">Invoice</th>
                <th className="px-3 py-2.5">Date &amp; Time</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Items</th>
                <th className="px-3 py-2.5">Payment</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.recentBills.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-ink">{b.invoiceNumber}</td>
                  <td className="px-3 py-3 tabular-nums text-slate-600">
                    {fmtDate(b.billDate)} · {b.time}
                  </td>
                  <td className="px-3 py-3 font-medium text-ink">{b.customer?.name || 'Walk-in customer'}</td>
                  <td className="px-3 py-3 text-slate-600">{b.items.length} line(s)</td>
                  <td className="px-3 py-3">
                    <Badge tone="slate">{b.paymentMethod}</Badge>
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-ink">{fmt(b.totalAmount)}</td>
                  <td className="px-5 py-3 text-right">
                    <Btn size="sm" variant="ghost" icon={FileText} onClick={() => setViewBill(b)}>
                      View Receipt
                    </Btn>
                  </td>
                </tr>
              ))}
              {data.recentBills.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-400">
                    No counter bills completed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {viewBill && <InvoiceModal bill={viewBill} onClose={() => setViewBill(null)} />}
      {submitOpen && (
        <ItemModal
          role="STAFF"
          product={null}
          onClose={() => setSubmitOpen(false)}
          onSave={async (payload) => {
            await api.post('/products', payload);
            toast('Item submitted to Owner Approval Queue', 'amber');
            setSubmitOpen(false);
            load();
          }}
        />
      )}
    </div>
  );
}
