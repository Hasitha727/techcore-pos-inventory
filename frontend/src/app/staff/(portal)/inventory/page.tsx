'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, Clock, Plus, ScanBarcode, Search, TriangleAlert } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { CATEGORIES, cx, fmt, isLowStock } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/lib/types';
import { Badge, Btn, Card, PageHead, inputCls } from '@/components/ui';
import { ItemModal } from '@/components/ItemModal';

function StaffInventoryContent() {
  const params = useSearchParams();
  const { toast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState(params.get('q') || '');
  const [cat, setCat] = useState('All');
  const [status, setStatus] = useState('All');
  const [lowOnly, setLowOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<Product[]>('/products');
      setProducts(res.data);
    } catch (e) {
      toast(extractError(e), 'red');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = products.filter(
    (p) =>
      p.status !== 'REJECTED' &&
      (cat === 'All' || p.category === cat) &&
      (status === 'All' || p.status === status) &&
      (!lowOnly || (p.status === 'APPROVED' && isLowStock(p))) &&
      (!q || (p.sku + ' ' + p.name + ' ' + p.specs.join(' ')).toLowerCase().includes(q.toLowerCase()))
  );

  const pendingCount = products.filter((p) => p.status === 'PENDING').length;

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title="Inventory Lookup"
        sub={`${products.length} catalog SKUs · read-only stock view for counter staff`}
        actions={
          <Btn icon={Plus} onClick={() => setModalOpen(true)}>
            Submit New Item
          </Btn>
        }
      />

      {pendingCount > 0 && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Clock size={17} className="mt-0.5 shrink-0" />
          <span>
            <b>{pendingCount}</b> submitted item(s) are <b>Pending Owner Approval</b> and cannot be sold at the POS until approved.
          </span>
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by SKU, name or compatibility spec…"
              className={cx(inputCls, 'h-9 pl-9')}
            />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={cx(inputCls, 'h-9 w-auto')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All categories' : c}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={cx(inputCls, 'h-9 w-auto')}>
            <option value="All">All statuses</option>
            <option value="APPROVED">Ready to Sell</option>
            <option value="PENDING">Pending Approval</option>
          </select>
          <button
            onClick={() => setLowOnly((v) => !v)}
            className={cx(
              'flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold',
              lowOnly ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-line bg-white text-slate-600'
            )}
          >
            <TriangleAlert size={14} /> Low stock only
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-3 py-2.5">Product Name</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Compatibility Specs</th>
                <th className="px-3 py-2.5">Stock Level</th>
                <th className="px-3 py-2.5 text-right">Unit Price</th>
                <th className="px-4 py-2.5">POS Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((p) => {
                const low = isLowStock(p);
                const pct = Math.min(100, (p.stock / Math.max(p.reorderLevel * 3, 1)) * 100);
                return (
                  <tr key={p.id} className={cx('hover:bg-slate-50/60', p.status === 'PENDING' && 'bg-amber-50/30')}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.sku}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5 font-medium text-ink">
                        {p.name}
                        {p.serialTracked && <ScanBarcode size={13} className="shrink-0 text-brand" />}
                      </div>
                      {p.status === 'PENDING' && p.submittedBy && (
                        <div className="text-[11px] text-slate-500">Submitted by {p.submittedBy}</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600">{p.category}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.specs.map((s) => (
                          <span key={s} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className={cx('w-7 text-right font-semibold tabular-nums', low ? 'text-rose-600' : 'text-ink')}>
                          {p.stock}
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                          <div className={cx('h-full rounded-full', low ? 'bg-bad' : 'bg-ok')} style={{ width: `${pct}%` }} />
                        </div>
                        {low && <TriangleAlert size={14} className="text-bad" />}
                      </div>
                      <div className="mt-0.5 text-[11px] tabular-nums text-slate-400">Reorder at {p.reorderLevel}</div>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums text-ink">{fmt(p.unitPrice)}</td>
                    <td className="px-4 py-3">
                      {p.status === 'APPROVED' ? (
                        <Badge tone="green" icon={Check}>Ready to Sell</Badge>
                      ) : (
                        <Badge tone="amber" icon={Clock}>Pending Owner Approval</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {modalOpen && (
        <ItemModal
          role="STAFF"
          product={null}
          onClose={() => setModalOpen(false)}
          onSave={async (payload) => {
            await api.post('/products', payload);
            toast('Item sent to Owner Approval Queue', 'amber');
            setModalOpen(false);
            load();
          }}
        />
      )}
    </div>
  );
}

export default function StaffInventoryPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-400">Loading inventory…</div>}>
      <StaffInventoryContent />
    </Suspense>
  );
}
