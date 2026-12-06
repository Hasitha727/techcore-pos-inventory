'use client';

import React, { useEffect, useState } from 'react';
import { BadgeCheck, Check, Copy, Cpu, FileText, Plus, Printer, X } from 'lucide-react';
import { addMonths, amountInWords, cx, fmt, fmtDate, money, warrantyLabel } from '@/lib/format';
import type { Bill } from '@/lib/types';
import { Btn } from './ui';

function BillBarcode({ value }: { value: number }) {
  const bars: React.ReactNode[] = [];
  let x = 0;
  String(value)
    .split('')
    .concat(['0', '7', '1'])
    .forEach((ch, i) => {
      const n = Number(ch) || 3;
      [1 + (n % 3), 1, 2 + (n % 2), 1, 1 + ((n + i) % 3)].forEach((w, j) => {
        if (j % 2 === 0) {
          bars.push(<rect key={`${i}-${j}`} x={x} y={0} width={w} height={30} fill="#0F172A" />);
        }
        x += w + 1;
      });
    });
  return (
    <svg viewBox={`0 0 ${x} 30`} className="h-8 w-40" preserveAspectRatio="none" aria-hidden="true">
      {bars}
    </svg>
  );
}

export function InvoiceModal({
  bill,
  fresh = false,
  onClose,
}: {
  bill: Bill;
  fresh?: boolean;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'a4' | 'thermal'>('a4');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const taxable = Number(bill.subtotal) - Number(bill.discountAmount || 0);
  const unitCount = bill.items.reduce((s, i) => s + i.qty, 0);
  const warrantySerialCount = bill.items
    .filter((i) => i.serials.length > 0 && i.warrantyMonths > 0)
    .reduce((s, i) => s + i.serials.length, 0);

  const plainText = [
    'TECHCORE COMPUTERS',
    'No. 44, Unity Plaza, Colombo 04 | 011 258 7741',
    'VAT Reg. 114582307-7000',
    '',
    `TAX INVOICE ${bill.invoiceNumber}`,
    `Date: ${fmtDate(bill.billDate)} ${bill.time} | Cashier: ${bill.cashierName} | Paid: ${bill.paymentMethod}`,
    `Customer: ${bill.customer ? `${bill.customer.name} (${bill.customer.phone})` : 'Walk-in customer'}`,
    '',
    ...bill.items.flatMap((it, idx) => [
      `${idx + 1}. ${it.name} x${it.qty}  LKR ${money(Number(it.unitPrice) * it.qty)}`,
      ...(it.serials.length ? [`   S/N: ${it.serials.join(', ')}`] : []),
      `   Warranty: ${warrantyLabel(it.warrantyMonths)}${
        it.warrantyMonths ? ` (until ${fmtDate(addMonths(bill.billDate, it.warrantyMonths))})` : ''
      }`,
    ]),
    '',
    `Subtotal: LKR ${money(bill.subtotal)}`,
    ...(Number(bill.discountAmount) > 0
      ? [`Discount (${bill.discountPct}%, approved by ${bill.discountApprovedBy || 'Admin'}): -LKR ${money(bill.discountAmount)}`]
      : []),
    `VAT 18%: LKR ${money(bill.vatAmount)}`,
    `TOTAL: LKR ${money(bill.totalAmount)}`,
    amountInWords(Number(bill.totalAmount)),
  ].join('\n');

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-[860px] flex-col overflow-hidden rounded-t-2xl bg-slate-100 shadow-2xl sm:rounded-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="no-print flex flex-wrap items-center gap-3 border-b border-line bg-white px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <FileText size={17} className="text-brand" />
              {fresh ? `Bill #${bill.billNumber} generated` : `Invoice for Bill #${bill.billNumber}`}
            </div>
            <div className="text-xs text-slate-500">
              {bill.invoiceNumber} · {fmt(bill.totalAmount)} · {bill.paymentMethod}
            </div>
          </div>
          <div className="flex rounded-lg border border-line bg-slate-50 p-0.5 text-xs font-semibold">
            {([
              ['a4', 'A4 Invoice'],
              ['thermal', '80mm Receipt'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setMode(id)}
                className={cx(
                  'rounded-md px-3 py-1.5',
                  mode === id ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-slate-700'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {fresh && (
          <div className="no-print flex items-center gap-2.5 border-b border-emerald-200 bg-emerald-50 px-5 py-2.5 text-[13px] text-emerald-800">
            <BadgeCheck size={17} className="shrink-0 text-ok" />
            <span>
              Sale committed to database. Stock updated
              {bill.customer ? ` and ${warrantySerialCount} serial warranties registered to ${bill.customer.name}` : ''}.
            </span>
          </div>
        )}

        <div className="overflow-auto px-3 py-5 sm:px-6">
          {mode === 'a4' ? (
            <div
              id="invoice-print"
              className="mx-auto w-full min-w-[620px] max-w-[760px] bg-white px-10 py-9 text-[12.5px] text-slate-700 shadow-sm ring-1 ring-slate-200"
            >
              <div className="flex items-start justify-between gap-6 border-b-2 border-ink pb-5">
                <div className="flex gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
                    <Cpu size={25} strokeWidth={2.2} />
                  </div>
                  <div>
                    <div className="font-display text-xl font-extrabold tracking-tight text-ink">
                      TechCore Computers
                    </div>
                    <div className="mt-0.5 leading-relaxed text-slate-500">
                      No. 44, Unity Plaza, Galle Road, Colombo 04
                      <br />
                      011 258 7741 · 077 258 7741 · sales@techcore.lk
                    </div>
                    <div className="mt-0.5 text-slate-500">
                      VAT Reg. No. <span className="font-mono text-slate-700">114582307-7000</span> · BR No. PV 00248815
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-[22px] font-extrabold tracking-[0.06em] text-ink">
                    TAX INVOICE
                  </div>
                  <div className="mt-1 font-mono text-[13px] font-semibold text-ink">{bill.invoiceNumber}</div>
                  <div className="mt-2 flex justify-end">
                    <BillBarcode value={bill.billNumber} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-[1.3fr_1fr] gap-6 py-5">
                <div>
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Bill to
                  </div>
                  {bill.customer ? (
                    <div className="leading-relaxed">
                      <div className="text-[14px] font-bold text-ink">{bill.customer.name}</div>
                      <div className="tabular-nums">{bill.customer.phone}</div>
                      <div>{bill.customer.city || 'Colombo'}</div>
                      <div className="text-slate-400">
                        Customer ID <span className="font-mono">C-{bill.customer.id}</span> · since{' '}
                        {fmtDate(bill.customer.since)}
                      </div>
                    </div>
                  ) : (
                    <div className="leading-relaxed">
                      <div className="text-[14px] font-bold text-ink">Walk-in customer</div>
                      <div className="text-slate-400">No customer attached. Warranty claims require this invoice.</div>
                    </div>
                  )}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 self-start">
                  {[
                    ['Bill No.', `#${bill.billNumber}`],
                    ['Date', fmtDate(bill.billDate)],
                    ['Time', bill.time],
                    ['Cashier', bill.cashierName],
                    ['Counter', `Counter ${bill.counterNo || 1}`],
                    ['Payment', bill.paymentMethod],
                  ].map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt className="text-slate-400">{k}</dt>
                      <dd className="text-right font-medium tabular-nums text-ink">{v}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </div>

              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-left text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
                    <th className="w-8 px-2 py-2">#</th>
                    <th className="px-2 py-2">Part description</th>
                    <th className="px-2 py-2">Serial No.</th>
                    <th className="px-2 py-2">Warranty</th>
                    <th className="px-2 py-2 text-right">Qty</th>
                    <th className="px-2 py-2 text-right">Unit (LKR)</th>
                    <th className="px-2 py-2 text-right">Amount (LKR)</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.items.map((it, i) => (
                    <tr key={i} className="border-b border-slate-200 align-top">
                      <td className="px-2 py-2.5 tabular-nums text-slate-400">{i + 1}</td>
                      <td className="px-2 py-2.5">
                        <div className="font-semibold text-ink">{it.name}</div>
                        <div className="font-mono text-[10.5px] text-slate-400">{it.sku}</div>
                      </td>
                      <td className="px-2 py-2.5 font-mono text-[11px] leading-relaxed text-slate-600">
                        {it.serials.length ? it.serials.map((s) => <div key={s}>{s}</div>) : <span className="font-sans text-slate-300">—</span>}
                      </td>
                      <td className="px-2 py-2.5">
                        {it.warrantyMonths > 0 ? (
                          <>
                            <div className="font-medium text-ink">{warrantyLabel(it.warrantyMonths)}</div>
                            <div className="text-[10.5px] text-slate-400">
                              until {fmtDate(addMonths(bill.billDate, it.warrantyMonths))}
                            </div>
                          </>
                        ) : (
                          <span className="text-slate-400">No warranty</span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{it.qty}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{money(it.unitPrice)}</td>
                      <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-ink">
                        {money(Number(it.unitPrice) * it.qty)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 grid grid-cols-[1fr_280px] gap-6">
                <div className="space-y-3">
                  {Number(bill.discountAmount) > 0 && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-700">
                        <BadgeCheck size={13} /> Approved discount · {bill.discountPct}%
                      </div>
                      <div className="mt-1 text-emerald-900">
                        Approved by <b>{bill.discountApprovedBy || 'Admin'}</b>
                        {bill.discountReason ? `. ${bill.discountReason}` : ''}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      Amount in words
                    </div>
                    <div className="mt-0.5 font-medium italic text-ink">{amountInWords(Number(bill.totalAmount))}</div>
                  </div>
                </div>

                <dl className="space-y-1.5 tabular-nums">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Subtotal ({unitCount} units)</dt>
                    <dd>{money(bill.subtotal)}</dd>
                  </div>
                  {Number(bill.discountAmount) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Approved discount ({bill.discountPct}%)</dt>
                      <dd>− {money(bill.discountAmount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Taxable amount</dt>
                    <dd>{money(taxable)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">VAT @ 18%</dt>
                    <dd>{money(bill.vatAmount)}</dd>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between rounded-lg bg-ink px-3 py-2.5 text-white">
                    <dt className="text-[11px] font-bold uppercase tracking-[0.1em]">Total (LKR)</dt>
                    <dd className="font-display text-lg font-extrabold">{money(bill.totalAmount)}</dd>
                  </div>
                  <div className="flex justify-between pt-1 text-[11px] text-slate-500">
                    <dt>Paid by {bill.paymentMethod}</dt>
                    <dd>Balance 0.00</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-7 grid grid-cols-[1.4fr_1fr] gap-8 border-t border-slate-200 pt-5">
                <div>
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Warranty terms
                  </div>
                  <ol className="list-decimal space-y-0.5 pl-4 text-[11px] leading-relaxed text-slate-500">
                    <li>Provide your registered mobile number or invoice with serial sticker intact for warranty claims.</li>
                    <li>Warranty covers manufacturing defects only. Burns, physical/water damage and power surges excluded.</li>
                    <li>Supplier RMA turnaround may take 7 to 21 working days.</li>
                    <li>Goods sold are not returnable or refundable except under warranty.</li>
                  </ol>
                </div>
                <div className="flex items-end gap-6">
                  {['Customer signature', 'Authorised by'].map((lbl) => (
                    <div
                      key={lbl}
                      className="flex-1 border-t border-dashed border-slate-400 pt-1.5 text-center text-[10.5px] text-slate-400"
                    >
                      {lbl}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div
              id="invoice-print"
              className="mx-auto w-[302px] bg-white px-4 py-5 font-mono text-[11px] leading-[1.45] text-slate-800 shadow-sm ring-1 ring-slate-200"
            >
              <div className="text-center">
                <div className="font-display text-[15px] font-extrabold text-ink">TECHCORE COMPUTERS</div>
                <div>No. 44, Unity Plaza, Colombo 04</div>
                <div>011 258 7741 · VAT 114582307-7000</div>
                <div className="mt-2 font-bold">TAX INVOICE</div>
                <div>{bill.invoiceNumber}</div>
              </div>
              <div className="my-2 border-t border-dashed border-slate-400" />
              <div className="flex justify-between">
                <span>{fmtDate(bill.billDate)}</span>
                <span>{bill.time}</span>
              </div>
              <div className="flex justify-between">
                <span>Bill #{bill.billNumber}</span>
                <span>Cashier: {bill.cashierName.split(' ')[0]}</span>
              </div>
              <div className="my-2 border-t border-dashed border-slate-400" />
              <div>Customer: {bill.customer ? bill.customer.name : 'Walk-in'}</div>
              {bill.customer && <div>Mobile: {bill.customer.phone}</div>}
              <div className="my-2 border-t border-dashed border-slate-400" />
              {bill.items.map((it, i) => (
                <div key={i} className="mb-1.5">
                  <div className="font-bold">{it.name}</div>
                  <div className="flex justify-between">
                    <span>
                      {it.qty} x {money(it.unitPrice)}
                    </span>
                    <span>{money(Number(it.unitPrice) * it.qty)}</span>
                  </div>
                  {it.serials.map((sn) => (
                    <div key={sn} className="text-slate-600">
                      S/N {sn}
                    </div>
                  ))}
                  {it.warrantyMonths > 0 && (
                    <div className="text-slate-600">
                      Wty {warrantyLabel(it.warrantyMonths)} to {fmtDate(addMonths(bill.billDate, it.warrantyMonths))}
                    </div>
                  )}
                </div>
              ))}
              <div className="my-2 border-t border-dashed border-slate-400" />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{money(bill.subtotal)}</span>
              </div>
              {Number(bill.discountAmount) > 0 && (
                <div className="flex justify-between">
                  <span>Discount {bill.discountPct}%</span>
                  <span>-{money(bill.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>VAT 18%</span>
                <span>{money(bill.vatAmount)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-slate-800 pt-1 text-[13px] font-bold">
                <span>TOTAL LKR</span>
                <span>{money(bill.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>{bill.paymentMethod}</span>
                <span>{money(bill.totalAmount)}</span>
              </div>
              <div className="my-2 border-t border-dashed border-slate-400" />
              <div className="text-center text-[10px]">
                Serial warranties registered digitally.
                <br />
                Thank you for shopping at TechCore!
              </div>
              <div className="mt-2 flex justify-center">
                <BillBarcode value={bill.billNumber} />
              </div>
            </div>
          )}
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-line bg-white px-4 py-3 sm:px-5">
          <span className="text-[11px] text-slate-400">Print-ready layout: A4 portrait or 80mm thermal paper</span>
          <div className="flex flex-wrap gap-2">
            <Btn variant="ghost" size="sm" icon={copied ? Check : Copy} onClick={copyText}>
              {copied ? 'Copied' : 'Copy text'}
            </Btn>
            <Btn variant="dark" size="sm" icon={Printer} onClick={() => window.print()}>
              Print / Save PDF
            </Btn>
            <Btn size="sm" icon={fresh ? Plus : Check} onClick={onClose}>
              {fresh ? 'Start new sale' : 'Done'}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
