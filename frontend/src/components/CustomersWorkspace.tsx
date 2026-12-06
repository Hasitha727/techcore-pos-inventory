'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ChevronDown, CircleX, FileText, Phone, Receipt, ScanBarcode, ShieldCheck,
} from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { cx, fmt, fmtDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Bill, CustomerDetail, CustomerSummary, DiscountRequest, WarrantyItem } from '@/lib/types';
import { Avatar, Badge, Btn, Card, PageHead, inputCls } from './ui';
import { InvoiceModal } from './InvoiceModal';

export function CustomersWorkspace({ isAdmin = false }: { isAdmin?: boolean }) {
  const params = useSearchParams();
  const { toast } = useToast();

  const [tab, setTab] = useState<'directory' | 'audit'>('directory');
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [query, setQuery] = useState(params.get('serial') || '');
  const [selectedId, setSelectedId] = useState<number | null>(params.get('id') ? Number(params.get('id')) : null);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [serialMatch, setSerialMatch] = useState<WarrantyItem | null>(null);
  const [openBillNo, setOpenBillNo] = useState<number | null>(null);
  const [invoiceBill, setInvoiceBill] = useState<Bill | null>(null);

  // Admin audit data
  const [auditBills, setAuditBills] = useState<Bill[]>([]);
  const [auditDiscounts, setAuditDiscounts] = useState<DiscountRequest[]>([]);

  useEffect(() => {
    api
      .get<CustomerSummary[]>('/customers')
      .then((res) => {
        setCustomers(res.data);
        if (!selectedId && res.data.length > 0) setSelectedId(res.data[0].id);
      })
      .catch((e) => toast(extractError(e), 'red'));

    if (isAdmin) {
      api
        .get<{ bills: Bill[]; discounts: DiscountRequest[] }>('/admin/sales-audit')
        .then((res) => {
          setAuditBills(res.data.bills);
          setAuditDiscounts(res.data.discounts);
        })
        .catch(() => {});
    }
  }, [isAdmin, selectedId, toast]);

  useEffect(() => {
    if (!selectedId) return;
    api
      .get<CustomerDetail>(`/customers/${selectedId}`)
      .then((res) => setDetail(res.data))
      .catch(() => {});
  }, [selectedId]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setSerialMatch(null);
      return;
    }
    const t = setTimeout(() => {
      api
        .get<WarrantyItem[]>('/warranty/lookup', { params: { serial: q } })
        .then((res) => setSerialMatch(res.data[0] || null))
        .catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  const qLower = query.trim().toLowerCase();
  const qDigits = qLower.replace(/\D/g, '');
  const filtered = customers.filter(
    (c) =>
      !qLower ||
      c.name.toLowerCase().includes(qLower) ||
      (qDigits.length >= 2 && c.phone.replace(/\D/g, '').includes(qDigits)) ||
      (serialMatch && serialMatch.customerId === c.id)
  );

  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
      <PageHead
        title={isAdmin ? 'Customers & Sales Audit' : 'Customers & Warranty Lookup'}
        sub="Search by phone number or scan any component serial number for instant paperless warranty verification."
        actions={
          isAdmin ? (
            <div className="flex rounded-lg border border-line bg-white p-0.5 text-xs font-semibold">
              <button
                onClick={() => setTab('directory')}
                className={cx('rounded-md px-3 py-1.5', tab === 'directory' ? 'bg-ink text-white' : 'text-slate-600')}
              >
                Customers & Warranty
              </button>
              <button
                onClick={() => setTab('audit')}
                className={cx('rounded-md px-3 py-1.5', tab === 'audit' ? 'bg-ink text-white' : 'text-slate-600')}
              >
                Sales & Discount Audit
              </button>
            </div>
          ) : undefined
        }
      />

      {tab === 'audit' && isAdmin ? (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-3.5 font-display text-[15px] font-bold text-ink">
              Recent Sales Invoices ({auditBills.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    <th className="px-5 py-2.5">Invoice</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Customer</th>
                    <th className="px-3 py-2.5">Cashier</th>
                    <th className="px-3 py-2.5">Payment</th>
                    <th className="px-3 py-2.5 text-right">Discount</th>
                    <th className="px-3 py-2.5 text-right">Total</th>
                    <th className="px-5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {auditBills.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-ink">{b.invoiceNumber}</td>
                      <td className="px-3 py-3 tabular-nums text-slate-600">{fmtDate(b.billDate)}</td>
                      <td className="px-3 py-3 font-medium text-ink">{b.customer?.name || 'Walk-in'}</td>
                      <td className="px-3 py-3 text-slate-600">{b.cashierName}</td>
                      <td className="px-3 py-3"><Badge tone="slate">{b.paymentMethod}</Badge></td>
                      <td className="px-3 py-3 text-right tabular-nums text-emerald-700">
                        {Number(b.discountAmount) > 0 ? `− ${fmt(b.discountAmount)}` : '—'}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums text-ink">{fmt(b.totalAmount)}</td>
                      <td className="px-5 py-3 text-right">
                        <Btn size="sm" variant="ghost" icon={FileText} onClick={() => setInvoiceBill(b)}>
                          Invoice
                        </Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-3.5 font-display text-[15px] font-bold text-ink">
              Discount Governance Audit Trail
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    <th className="px-5 py-2.5">Ref / Customer</th>
                    <th className="px-3 py-2.5">Requested By</th>
                    <th className="px-3 py-2.5">Discount</th>
                    <th className="px-3 py-2.5">Reason</th>
                    <th className="px-3 py-2.5">Decision By</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {auditDiscounts.map((d) => (
                    <tr key={d.id}>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-ink">{d.label}</div>
                        <div className="text-xs text-slate-500">{d.customerName}</div>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{d.requestedBy}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums text-rose-600">
                        {d.discountPct}% (− {fmt(d.discountAmount)})
                      </td>
                      <td className="max-w-xs px-3 py-3 text-xs text-slate-600">{d.reason}</td>
                      <td className="px-3 py-3 text-slate-600">{d.decidedBy || '—'}</td>
                      <td className="px-5 py-3">
                        <Badge tone={d.status === 'APPROVED' || d.status === 'CONSUMED' ? 'green' : d.status === 'PENDING' ? 'amber' : 'red'}>
                          {d.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        <>
          <div className="relative mb-4">
            <ScanBarcode size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Customer name, phone (077…), or scan serial number (e.g. S6Z2NJ0W418823 or U3HN1182A0217)"
              className={cx(inputCls, 'h-12 pl-11 text-[15px]')}
            />
          </div>

          {serialMatch && (
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
              <ScanBarcode size={18} className="text-brand" />
              <div className="min-w-0 flex-1 text-sm">
                <span className="font-mono font-semibold text-ink">{serialMatch.serialNumber}</span>
                <span className="text-slate-600">
                  {' '}· {serialMatch.productName} · sold to <b>{serialMatch.customerName}</b> on{' '}
                  {fmtDate(serialMatch.purchaseDate)} (Bill #{serialMatch.billNumber})
                </span>
              </div>
              {serialMatch.active ? (
                <Badge tone="green" icon={ShieldCheck}>
                  Active until {fmtDate(serialMatch.warrantyExpiry)} ({serialMatch.daysRemaining}d left)
                </Badge>
              ) : (
                <Badge tone="red" icon={CircleX}>
                  Expired {fmtDate(serialMatch.warrantyExpiry)}
                </Badge>
              )}
              {serialMatch.customerId && (
                <Btn size="sm" variant="ghost" onClick={() => setSelectedId(serialMatch.customerId!)}>
                  Open profile
                </Btn>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
            <Card className="h-fit overflow-hidden">
              <div className="border-b border-line px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                {filtered.length} customers
              </div>
              <div className="divide-y divide-line">
                {filtered.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedId(c.id);
                      setOpenBillNo(null);
                    }}
                    className={cx(
                      'flex w-full items-center gap-3 px-4 py-3 text-left',
                      selectedId === c.id ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                    )}
                  >
                    <Avatar name={c.name} size="sm" tone={selectedId === c.id ? 'blue' : 'slate'} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-ink">{c.name}</div>
                      <div className="text-xs tabular-nums text-slate-500">{c.phone}</div>
                    </div>
                    {c.activeWarranties > 0 && (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                        <ShieldCheck size={12} /> {c.activeWarranties}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </Card>

            {detail && (
              <div className="min-w-0 space-y-4">
                <Card className="p-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <Avatar name={detail.profile.name} size="lg" tone="blue" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-lg font-bold text-ink">{detail.profile.name}</h2>
                      <div className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-slate-500">
                        <span className="flex items-center gap-1 tabular-nums">
                          <Phone size={13} /> {detail.profile.phone}
                        </span>
                        <span>{detail.profile.city}</span>
                        <span>Customer since {fmtDate(detail.profile.since)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl border border-line">
                    {[
                      ['Lifetime spend', fmt(detail.profile.lifetimeSpend)],
                      ['Bills', detail.profile.billCount],
                      ['Active warranties', detail.profile.activeWarranties],
                    ].map(([lbl, val]) => (
                      <div key={String(lbl)} className="px-3 py-2.5">
                        <div className="text-[11px] text-slate-500">{lbl}</div>
                        <div className="mt-0.5 truncate font-display text-[15px] font-bold tabular-nums text-ink">{val}</div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                    <h3 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
                      <ShieldCheck size={16} className="text-brand" /> Serial Warranty Ledger
                    </h3>
                    <span className="text-xs text-slate-500">{detail.warranties.length} tracked units</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-sm">
                      <thead>
                        <tr className="bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          <th className="px-5 py-2.5">Component</th>
                          <th className="px-3 py-2.5">Serial Number</th>
                          <th className="px-3 py-2.5">Purchased</th>
                          <th className="px-3 py-2.5">Expiry</th>
                          <th className="px-5 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {detail.warranties.map((w) => (
                          <tr
                            key={w.serialNumber}
                            className={cx(serialMatch?.serialNumber === w.serialNumber && 'bg-blue-50')}
                          >
                            <td className="px-5 py-3">
                              <div className="font-medium text-ink">{w.productName}</div>
                              <div className="text-[11px] text-slate-400">Bill #{w.billNumber}</div>
                            </td>
                            <td className="px-3 py-3 font-mono text-xs text-slate-700">{w.serialNumber}</td>
                            <td className="px-3 py-3 tabular-nums text-slate-600">{fmtDate(w.purchaseDate)}</td>
                            <td className="px-3 py-3 tabular-nums text-slate-600">
                              {fmtDate(w.warrantyExpiry)}
                              {w.active && (
                                <div className="text-[11px] text-slate-400">{w.daysRemaining} days left</div>
                              )}
                            </td>
                            <td className="px-5 py-3">
                              {w.active ? (
                                <Badge tone="green" icon={ShieldCheck}>Active Warranty</Badge>
                              ) : (
                                <Badge tone="red" icon={CircleX}>Expired</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                        {detail.warranties.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                              No serial-tracked purchases yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>

                <Card className="overflow-hidden">
                  <div className="border-b border-line px-5 py-3.5">
                    <h3 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
                      <Receipt size={16} className="text-slate-500" /> Purchase History
                    </h3>
                  </div>
                  <div className="divide-y divide-line">
                    {detail.bills.map((b) => (
                      <div key={b.billNumber}>
                        <button
                          onClick={() => setOpenBillNo(openBillNo === b.billNumber ? null : b.billNumber)}
                          className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50"
                        >
                          <ChevronDown
                            size={16}
                            className={cx('shrink-0 text-slate-400 transition-transform', openBillNo === b.billNumber && 'rotate-180')}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-ink">
                              Bill #{b.billNumber} <span className="font-mono text-xs font-normal text-slate-400">({b.invoiceNumber})</span>
                            </div>
                            <div className="truncate text-xs text-slate-500">
                              {fmtDate(b.billDate)} · {b.items.length} items · {b.paymentMethod} · {b.cashierName}
                            </div>
                          </div>
                          <div className="text-sm font-bold tabular-nums text-ink">{fmt(b.totalAmount)}</div>
                        </button>
                        {openBillNo === b.billNumber && (
                          <div className="bg-slate-50/70 px-5 pb-4 pl-12">
                            <div className="flex justify-end pb-2 pt-1">
                              <Btn size="sm" variant="ghost" icon={FileText} onClick={() => setInvoiceBill(b)}>
                                View A4 / 80mm Invoice
                              </Btn>
                            </div>
                            <table className="w-full text-xs">
                              <tbody className="divide-y divide-line">
                                {b.items.map((it) => (
                                  <tr key={it.id}>
                                    <td className="py-2 pr-3">
                                      <div className="font-medium text-slate-700">
                                        {it.qty} × {it.name}
                                      </div>
                                      {it.serials.length > 0 && (
                                        <div className="font-mono text-[10.5px] text-slate-400">
                                          S/N {it.serials.join(', ')}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-2 text-right tabular-nums text-slate-700">
                                      {fmt(Number(it.unitPrice) * it.qty)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </div>
        </>
      )}

      {invoiceBill && <InvoiceModal bill={invoiceBill} onClose={() => setInvoiceBill(null)} />}
    </div>
  );
}
