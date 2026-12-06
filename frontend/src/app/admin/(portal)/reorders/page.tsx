'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Clock, Mail, PackageCheck, Send, Truck } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type { EmailAlertLog, Product, ReorderRecommendation } from '@/lib/types';
import { Badge, Btn, Card, PageHead, StockBadge } from '@/components/ui';

export default function AdminReordersPage() {
  const { toast } = useToast();
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [reorders, setReorders] = useState<ReorderRecommendation[]>([]);
  const [alerts, setAlerts] = useState<EmailAlertLog[]>([]);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const [lRes, rRes, aRes] = await Promise.all([
        api.get<Product[]>('/reorders/low-stock'),
        api.get<ReorderRecommendation[]>('/reorders'),
        api.get<EmailAlertLog[]>('/alerts'),
      ]);
      setLowStock(lRes.data);
      setReorders(rRes.data);
      setAlerts(aRes.data);
    } catch (e) {
      toast(extractError(e), 'red');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: number, status: string, label: string) => {
    try {
      await api.patch(`/reorders/${id}/status`, { status });
      toast(label, status === 'RECEIVED' ? 'green' : 'blue');
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  const createPoForLowStock = async (p: Product) => {
    try {
      const rec = await api.post<ReorderRecommendation>('/reorders/recommend', {
        productId: p.id,
        recommendedQty: Math.max(p.reorderLevel * 3, 5),
        priority: 'HIGH',
        supplierName: 'Lanka Tech Imports (Pvt) Ltd',
        note: 'Direct owner PO generated from low-stock monitor',
      });
      await api.patch(`/reorders/${rec.data.id}/status`, { status: 'ORDERED' });
      toast(`Purchase Order raised for ${p.shortName}`, 'blue');
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  const sendBatchEmail = async () => {
    setSending(true);
    try {
      await api.post('/reorders/send-email', { recipient: 'ruwan@techcore.lk' });
      toast('Batch low-stock reorder email dispatched & logged', 'green');
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title="Reorders & Automated Email Alerts"
        sub="Manage supplier purchase orders from staff recommendations and audit automated low-stock email triggers."
        actions={
          <Btn variant="dark" icon={Send} disabled={sending} onClick={sendBatchEmail}>
            {sending ? 'Sending…' : 'Send Batch Reorder Email'}
          </Btn>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {/* Active Reorder Recommendations / POs */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="font-display text-[15px] font-bold text-ink">Supplier Reorder Queue ({reorders.length})</h2>
              <span className="text-xs text-slate-500">Staff recommendations &amp; POs</span>
            </div>
            <div className="divide-y divide-line">
              {reorders.map((r) => (
                <div key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      {r.productName}
                      <Badge tone={r.priority === 'HIGH' ? 'red' : r.priority === 'MEDIUM' ? 'amber' : 'slate'}>
                        {r.priority}
                      </Badge>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      Order <b>{r.recommendedQty}</b> units · Supplier: {r.supplierName} · by {r.requestedBy}
                    </div>
                    {r.note && <div className="mt-1 text-xs text-slate-600">{r.note}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    {r.status === 'SUBMITTED' && (
                      <Btn
                        size="sm"
                        variant="dark"
                        icon={Truck}
                        onClick={() => updateStatus(r.id, 'ORDERED', `PO created for ${r.productName}`)}
                      >
                        Create PO
                      </Btn>
                    )}
                    {r.status === 'ORDERED' && (
                      <Btn
                        size="sm"
                        variant="success"
                        icon={PackageCheck}
                        onClick={() =>
                          updateStatus(r.id, 'RECEIVED', `Received +${r.recommendedQty} ${r.productName} into stock!`)
                        }
                      >
                        Mark Received
                      </Btn>
                    )}
                    <Badge
                      tone={r.status === 'RECEIVED' ? 'green' : r.status === 'ORDERED' ? 'blue' : 'amber'}
                      icon={r.status === 'RECEIVED' ? Check : r.status === 'ORDERED' ? Truck : Clock}
                    >
                      {r.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Low-Stock Monitor */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-3.5 font-display text-[15px] font-bold text-ink">
              Live Low-Stock SKUs ({lowStock.length})
            </div>
            <div className="divide-y divide-line">
              {lowStock.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <div className="text-sm font-semibold text-ink">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{p.sku}</span> · Reorder threshold: {p.reorderLevel}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StockBadge p={p} />
                    <Btn size="sm" variant="ghost" icon={Truck} onClick={() => createPoForLowStock(p)}>
                      Create PO
                    </Btn>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Automated Owner Email Alert Log */}
        <Card className="h-fit overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <h2 className="font-display text-[15px] font-bold text-ink">Automated Owner Email Log</h2>
              <p className="text-xs text-slate-500">Dispatched via Spring Mail whenever stock breaches reorder levels.</p>
            </div>
            <Mail size={18} className="shrink-0 text-slate-400" />
          </div>
          <div className="divide-y divide-line">
            {alerts.map((a) => (
              <div key={a.id} className="flex items-start gap-3 px-5 py-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <Mail size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink">{a.subject}</div>
                  <div className="text-xs text-slate-500">
                    To: <span className="font-mono">{a.recipientEmail}</span>
                    {a.reorderLevel !== null && a.reorderLevel !== undefined && ` · Reorder at ${a.reorderLevel}`}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <Badge tone="green" icon={Check}>{a.deliveryStatus}</Badge>
                  <div className="mt-1 text-[11px] text-slate-400">{a.sentAt}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
