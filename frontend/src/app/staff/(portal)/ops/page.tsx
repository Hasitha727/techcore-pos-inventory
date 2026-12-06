'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Clock, PackageX, Phone, Pin, Plus, Send, Trash2 } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { cx } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { BusinessNote, DamageReport, Product } from '@/lib/types';
import { Avatar, Badge, Btn, Card, Field, PageHead, TONES, inputCls } from '@/components/ui';

export default function StaffOpsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [damages, setDamages] = useState<DamageReport[]>([]);
  const [notes, setNotes] = useState<BusinessNote[]>([]);

  // Damage form
  const [pid, setPid] = useState('');
  const [serial, setSerial] = useState('');
  const [reason, setReason] = useState('Dead on arrival (DOA)');
  const [supplier, setSupplier] = useState('Lanka Tech Imports (Pvt) Ltd');
  const [details, setDetails] = useState('');

  // Note form
  const [noteType, setNoteType] = useState<'SHIFT_NOTE' | 'CUSTOMER_REQUEST' | 'REMINDER'>('SHIFT_NOTE');
  const [noteBody, setNoteBody] = useState('');

  const load = useCallback(async () => {
    try {
      const [pRes, dRes, nRes] = await Promise.all([
        api.get<Product[]>('/products', { params: { status: 'APPROVED' } }),
        api.get<DamageReport[]>('/damages'),
        api.get<BusinessNote[]>('/notes'),
      ]);
      const serialItems = pRes.data.filter((p) => p.serialTracked);
      setProducts(serialItems);
      if (!pid && serialItems[0]) setPid(String(serialItems[0].id));
      setDamages(dRes.data);
      setNotes(nRes.data);
    } catch (e) {
      toast(extractError(e), 'red');
    }
  }, [pid, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const submitDamage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serial.trim()) return toast('Enter the damaged unit serial number', 'red');
    try {
      await api.post('/damages', {
        productId: Number(pid),
        serialNumber: serial,
        reason,
        supplierName: supplier,
        details,
      });
      setSerial('');
      setDetails('');
      toast('Damaged unit logged & deducted from sellable stock', 'amber');
      load();
    } catch (err) {
      toast(extractError(err), 'red');
    }
  };

  const postNote = async () => {
    if (!noteBody.trim()) return;
    try {
      await api.post('/notes', { noteType, body: noteBody, pinned: false });
      setNoteBody('');
      toast('Shift note posted to the team board');
      load();
    } catch (err) {
      toast(extractError(err), 'red');
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title="Damages & Counter Shift Notes"
        sub="Log defective hardware for supplier RMA and keep shift handovers synced with the team."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Left: Log Damaged / Defective Stock */}
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
              <PackageX size={17} className="text-bad" /> Log Damaged / Defective Item
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Removes 1 unit from sellable inventory and queues it for Owner supplier RMA tracking.
            </p>
            <form onSubmit={submitDamage} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Product" className="sm:col-span-2">
                <select value={pid} onChange={(e) => setPid(e.target.value)} className={inputCls}>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.stock} in stock)
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Serial Number">
                <input
                  value={serial}
                  onChange={(e) => setSerial(e.target.value)}
                  placeholder="Scan S/N"
                  className={cx(inputCls, 'font-mono text-xs')}
                />
              </Field>
              <Field label="Damage Reason">
                <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
                  {[
                    'Dead on arrival (DOA)',
                    'Physical damage in transit',
                    'Failed under stress testing',
                    'Customer return (defect)',
                    'Water / moisture damage',
                  ].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Field>
              <Field label="Supplier" className="sm:col-span-2">
                <select value={supplier} onChange={(e) => setSupplier(e.target.value)} className={inputCls}>
                  {['Lanka Tech Imports (Pvt) Ltd', 'Metro Components', 'Unity Plaza Distributors'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Observed Details (Optional)" className="sm:col-span-2">
                <input
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Fan rattle, no display output, etc."
                  className={inputCls}
                />
              </Field>
              <div className="sm:col-span-2">
                <Btn type="submit" icon={Plus}>
                  Log Damaged Unit
                </Btn>
              </div>
            </form>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-3.5 font-display text-[15px] font-bold text-ink">
              Logged Damaged Stock ({damages.length})
            </div>
            <div className="divide-y divide-line">
              {damages.map((d) => (
                <div key={d.id} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div>
                    <div className="text-sm font-semibold text-ink">{d.productName}</div>
                    <div className="font-mono text-xs text-slate-600">S/N {d.serialNumber}</div>
                    <div className="mt-1 text-xs text-slate-500">{d.reason} · {d.supplierName}</div>
                  </div>
                  <Badge
                    tone={
                      d.status === 'REPLACED'
                        ? 'green'
                        : d.status === 'RMA_PENDING'
                        ? 'amber'
                        : d.status === 'REJECTED'
                        ? 'red'
                        : 'slate'
                    }
                  >
                    {d.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Counter Shift Notes */}
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-display text-[15px] font-bold text-ink">Counter Shift Notes</h2>
            <textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              rows={3}
              placeholder="Post cash drawer balance, customer part request, or handover reminder…"
              className={cx(inputCls, 'mt-3 h-auto resize-none py-2.5')}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {([
                  ['SHIFT_NOTE', 'Shift Note', Clock, 'blue'],
                  ['CUSTOMER_REQUEST', 'Customer Request', Phone, 'green'],
                  ['REMINDER', 'Reminder', Bell, 'amber'],
                ] as const).map(([key, label, Icon, tone]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setNoteType(key)}
                    className={cx(
                      'flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 ring-inset',
                      noteType === key ? TONES[tone] : 'text-slate-500 ring-line'
                    )}
                  >
                    <Icon size={12} /> {label}
                  </button>
                ))}
              </div>
              <Btn size="sm" icon={Send} disabled={!noteBody.trim()} onClick={postNote}>
                Post Shift Note
              </Btn>
            </div>
          </Card>

          <div className="space-y-3">
            {notes.map((n) => (
              <Card key={n.id} className={cx('p-4', n.pinned && 'border-amber-300 bg-amber-50/40')}>
                <div className="mb-2 flex items-center justify-between">
                  <Badge tone={n.noteType === 'ANNOUNCEMENT' ? 'amber' : n.noteType === 'CUSTOMER_REQUEST' ? 'green' : 'blue'}>
                    {n.noteType.replace('_', ' ')}
                  </Badge>
                  {n.pinned && <Pin size={14} className="text-amber-600" fill="currentColor" />}
                </div>
                <p className="text-sm leading-relaxed text-slate-700">{n.body}</p>
                <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5">
                  <Avatar name={n.authorName} size="sm" tone={n.authorRole === 'ADMIN' ? 'navy' : 'slate'} />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="font-semibold text-ink">{n.authorName}</div>
                    <div className="text-slate-400">
                      {n.authorRole} · {n.createdAt}
                    </div>
                  </div>
                  {n.authorName === user?.fullName && (
                    <button
                      onClick={async () => {
                        await api.delete(`/notes/${n.id}`);
                        toast('Note removed');
                        load();
                      }}
                      className="rounded p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
