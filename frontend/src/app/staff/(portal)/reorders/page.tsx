'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Clock, Send, TriangleAlert, Truck } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { cx } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Product, ReorderRecommendation } from '@/lib/types';
import { Badge, Btn, Card, Field, PageHead, StockBadge, inputCls } from '@/components/ui';

export default function StaffReordersPage() {
  const { toast } = useToast();
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [reorders, setReorders] = useState<ReorderRecommendation[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [qty, setQty] = useState('10');
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    try {
      const [lRes, rRes] = await Promise.all([
        api.get<Product[]>('/reorders/low-stock'),
        api.get<ReorderRecommendation[]>('/reorders'),
      ]);
      setLowStock(lRes.data);
      setReorders(rRes.data);
      if (!selectedId && lRes.data[0]) setSelectedId(String(lRes.data[0].id));
    } catch (e) {
      toast(extractError(e), 'red');
    }
  }, [selectedId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const quickRecommend = async (p: Product) => {
    try {
      await api.post('/reorders/recommend', {
        productId: p.id,
        recommendedQty: Math.max(p.reorderLevel * 3, 5),
        priority: p.stock <= 1 ? 'HIGH' : 'MEDIUM',
        note: `Counter low-stock flag (${p.stock} remaining)`,
      });
      toast(`Recommended reorder for ${p.shortName} sent to Owner`);
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    try {
      await api.post('/reorders/recommend', {
        productId: Number(selectedId),
        recommendedQty: Number(qty) || 5,
        priority,
        note: note || 'Counter demand recommendation',
      });
      setNote('');
      toast('Reorder recommendation submitted to Owner');
      load();
    } catch (err) {
      toast(extractError(err), 'red');
    }
  };

  const alreadySubmitted = new Set(reorders.filter((r) => r.status === 'SUBMITTED').map((r) => r.productId));

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title="Low Stock & Reorders"
        sub="Flag low-stock components so the owner can issue supplier purchase orders before stockouts occur."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
              <TriangleAlert size={16} className="text-bad" /> Low-Stock Items ({lowStock.length})
            </h2>
            <span className="text-xs text-slate-500">stock ≤ reorder level</span>
          </div>
          <div className="divide-y divide-line">
            {lowStock.map((p) => {
              const sent = alreadySubmitted.has(p.id);
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink">{p.name}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">{p.sku}</span> · Reorder at {p.reorderLevel}
                    </div>
                  </div>
                  <StockBadge p={p} />
                  {sent ? (
                    <Badge tone="green" icon={Check}>Recommended to Owner</Badge>
                  ) : (
                    <Btn size="sm" variant="ghost" icon={Send} onClick={() => quickRecommend(p)}>
                      Recommend Reorder
                    </Btn>
                  )}
                </div>
              );
            })}
            {lowStock.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-slate-400">All approved stock levels are healthy.</div>
            )}
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="font-display text-[15px] font-bold text-ink">Custom Reorder Recommendation</h3>
            <form onSubmit={submitForm} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Low-Stock Item" className="sm:col-span-2">
                <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className={inputCls}>
                  {lowStock.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.stock} left)
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Quantity to Order">
                <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Priority">
                <div className="flex gap-1.5">
                  {(['HIGH', 'MEDIUM', 'LOW'] as const).map((pr) => (
                    <button
                      type="button"
                      key={pr}
                      onClick={() => setPriority(pr)}
                      className={cx(
                        'h-10 flex-1 rounded-lg border text-xs font-semibold',
                        priority === pr ? 'border-brand bg-blue-50 text-brand' : 'border-line text-slate-500'
                      )}
                    >
                      {pr}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Note for Owner" className="sm:col-span-2">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Customer quotes pending, urgent demand…"
                  className={inputCls}
                />
              </Field>
              <div className="sm:col-span-2">
                <Btn type="submit" icon={Send} disabled={!selectedId}>
                  Submit Recommendation
                </Btn>
              </div>
            </form>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-3.5 font-display text-[15px] font-bold text-ink">
              Submitted Recommendations
            </div>
            <div className="divide-y divide-line">
              {reorders.map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div>
                    <div className="text-sm font-semibold text-ink">{r.productName}</div>
                    <div className="text-xs text-slate-500">
                      Qty <b>{r.recommendedQty}</b> · {r.requestedBy} · {r.createdAt}
                    </div>
                    {r.note && <div className="mt-1 text-xs text-slate-600">{r.note}</div>}
                  </div>
                  <Badge tone={r.status === 'ORDERED' || r.status === 'RECEIVED' ? 'blue' : 'amber'} icon={r.status === 'ORDERED' ? Truck : Clock}>
                    {r.status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
