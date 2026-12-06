'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, Clock, PackageX, Phone, Pin, Send, Trash2 } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { cx } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { BusinessNote, DamageReport } from '@/lib/types';
import { Avatar, Badge, Btn, Card, PageHead, TONES, inputCls } from '@/components/ui';

const RMA_TONES: Record<string, keyof typeof TONES> = {
  NOT_RAISED: 'slate',
  RMA_PENDING: 'amber',
  CREDIT_NOTE: 'blue',
  REPLACED: 'green',
  REJECTED: 'red',
};

export default function AdminDamagesNotesPage() {
  const { toast } = useToast();
  const [damages, setDamages] = useState<DamageReport[]>([]);
  const [notes, setNotes] = useState<BusinessNote[]>([]);

  const [noteType, setNoteType] = useState<'ANNOUNCEMENT' | 'REMINDER' | 'SHIFT_NOTE'>('ANNOUNCEMENT');
  const [noteBody, setNoteBody] = useState('');
  const [pinned, setPinned] = useState(true);

  const load = useCallback(async () => {
    try {
      const [dRes, nRes] = await Promise.all([
        api.get<DamageReport[]>('/damages'),
        api.get<BusinessNote[]>('/notes'),
      ]);
      setDamages(dRes.data);
      setNotes(nRes.data);
    } catch (e) {
      toast(extractError(e), 'red');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateRma = async (id: number, status: string) => {
    try {
      await api.patch(`/damages/${id}/status`, { status });
      toast(
        status === 'REPLACED'
          ? 'RMA marked Replaced (+1 healthy unit restored to stock)'
          : `RMA status updated to ${status.replace('_', ' ')}`,
        status === 'REPLACED' ? 'green' : 'blue'
      );
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  const postAnnouncement = async () => {
    if (!noteBody.trim()) return;
    try {
      await api.post('/notes', { noteType, body: noteBody, pinned });
      setNoteBody('');
      toast('Business note posted to team board');
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title="Supplier RMA & Business Notes"
        sub="Track defective serials through supplier RMA recovery and pin announcements for counter shifts."
      />

      <div className="space-y-6">
        {/* Supplier RMA & Defective Stock */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
              <PackageX size={17} className="text-bad" /> Supplier RMA &amp; Defective Stock ({damages.length})
            </h2>
            <span className="text-xs text-slate-500">Marking Replaced automatically restores sellable stock</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-5 py-2.5">Component</th>
                  <th className="px-3 py-2.5">Serial Number</th>
                  <th className="px-3 py-2.5">Damage Reason</th>
                  <th className="px-3 py-2.5">Supplier / RMA #</th>
                  <th className="px-3 py-2.5">Logged By</th>
                  <th className="px-5 py-2.5 text-right">Supplier RMA Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {damages.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-ink">{d.productName}</td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-700">{d.serialNumber}</td>
                    <td className="max-w-[240px] px-3 py-3 text-slate-600">{d.reason}</td>
                    <td className="px-3 py-3">
                      <div className="text-slate-700">{d.supplierName}</div>
                      {d.rmaNumber && <div className="font-mono text-[11px] text-brand">{d.rmaNumber}</div>}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">
                      {d.loggedBy}
                      <br />
                      {d.createdAt}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <select
                          value={d.status}
                          onChange={(e) => updateRma(d.id, e.target.value)}
                          className={cx(
                            'h-8 rounded-full border-0 px-3 text-xs font-semibold ring-1 ring-inset',
                            TONES[RMA_TONES[d.status] || 'slate']
                          )}
                        >
                          <option value="NOT_RAISED">Not Raised</option>
                          <option value="RMA_PENDING">RMA Pending</option>
                          <option value="CREDIT_NOTE">Credit Note</option>
                          <option value="REPLACED">Replaced</option>
                          <option value="REJECTED">Rejected</option>
                        </select>
                        {d.status !== 'REPLACED' && (
                          <Btn size="sm" variant="success" icon={Check} onClick={() => updateRma(d.id, 'REPLACED')}>
                            Mark Replaced
                          </Btn>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Business Notes & Pinned Announcements */}
        <div>
          <h2 className="mb-3 font-display text-base font-bold text-ink">Business Notes &amp; Pinned Announcements</h2>
          <Card className="mb-4 p-4">
            <textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              rows={2}
              placeholder="Post an owner announcement, supplier delivery reminder, or shift policy update…"
              className={cx(inputCls, 'h-auto resize-none py-2.5')}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {([
                  ['ANNOUNCEMENT', 'Announcement', Bell, 'amber'],
                  ['REMINDER', 'Reminder', Clock, 'blue'],
                  ['SHIFT_NOTE', 'Shift Note', Phone, 'green'],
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
                <label className="ml-2 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(e) => setPinned(e.target.checked)}
                    className="h-3.5 w-3.5 accent-amber-500"
                  />
                  Pin to top
                </label>
              </div>
              <Btn size="sm" variant="dark" icon={Send} disabled={!noteBody.trim()} onClick={postAnnouncement}>
                Post Announcement
              </Btn>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {notes.map((n) => (
              <Card key={n.id} className={cx('flex flex-col p-4', n.pinned && 'border-amber-300 bg-amber-50/40')}>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <Badge tone={n.noteType === 'ANNOUNCEMENT' || n.noteType === 'REMINDER' ? 'amber' : n.noteType === 'CUSTOMER_REQUEST' ? 'green' : 'blue'}>
                    {n.noteType.replace('_', ' ')}
                  </Badge>
                  <button
                    onClick={async () => {
                      await api.patch(`/notes/${n.id}/pin`);
                      load();
                    }}
                    className={cx('rounded-md p-1', n.pinned ? 'text-amber-600' : 'text-slate-300 hover:text-slate-500')}
                    title={n.pinned ? 'Unpin' : 'Pin to top'}
                  >
                    <Pin size={15} fill={n.pinned ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <p className="flex-1 text-sm leading-relaxed text-slate-700">{n.body}</p>
                <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                  <Avatar name={n.authorName} size="sm" tone={n.authorRole === 'ADMIN' ? 'navy' : 'slate'} />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="font-semibold text-ink">{n.authorName}</div>
                    <div className="text-slate-400">
                      {n.authorRole} · {n.createdAt}
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      await api.delete(`/notes/${n.id}`);
                      toast('Note deleted');
                      load();
                    }}
                    className="rounded p-1 text-slate-300 hover:text-rose-600"
                    title="Delete note"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
