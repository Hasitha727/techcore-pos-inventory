'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft, Banknote, Check, CircleCheck, ClipboardList, Clock, CreditCard,
  Info, Landmark, LayoutGrid, Minus, Percent, Phone, Plus, Receipt, ScanBarcode,
  ShoppingCart, Trash2, TriangleAlert, UserPlus, X,
} from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { CATEGORIES, cx, fmt, fmtDate } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Bill, CompatCheckResponse, CompatIssue, CustomerSummary, DiscountRequest, Product } from '@/lib/types';
import { Avatar, Badge, Btn, CAT_ICON, Card, StockBadge, inputCls } from './ui';
import { InvoiceModal } from './InvoiceModal';

interface CartLine {
  key: string;
  productId: number;
  qty: number;
  serials: string[];
}

export function PosWorkspace({ mode }: { mode: 'staff' | 'admin' }) {
  const { counterTerminal } = useAuth();
  const { toast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [nextBillNo, setNextBillNo] = useState<number>(1043);
  const [loading, setLoading] = useState(true);

  const [cat, setCat] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [cart, setCart] = useState<CartLine[]>([]);
  const [compat, setCompat] = useState<CompatCheckResponse>({ compatible: true, checkedCount: 0, issues: [] });
  const [dismissed, setDismissed] = useState<string[]>([]);

  // Customer attach / quick create
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);
  const [custQuery, setCustQuery] = useState('');
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcCity, setQcCity] = useState('');

  // Discount state
  const [showDiscountForm, setShowDiscountForm] = useState(false);
  const [discPct, setDiscPct] = useState(5);
  const [discReason, setDiscReason] = useState('');
  const [activeDiscountReq, setActiveDiscountReq] = useState<DiscountRequest | null>(null);
  const [ownerInstantPct, setOwnerInstantPct] = useState<number>(0);
  const [ownerInstantReason, setOwnerInstantReason] = useState<string>('');

  // Checkout state
  const [payment, setPayment] = useState<'CASH' | 'CARD' | 'TRANSFER'>('CASH');
  const [submitting, setSubmitting] = useState(false);
  const [completedBill, setCompletedBill] = useState<Bill | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [pRes, cRes, nRes] = await Promise.all([
        api.get<Product[]>('/products', { params: { status: 'APPROVED' } }),
        api.get<CustomerSummary[]>('/customers'),
        api.get<{ nextBillNumber: number }>('/pos/next-bill-number'),
      ]);
      setProducts(pRes.data);
      setCustomers(cRes.data);
      setNextBillNo(nRes.data.nextBillNumber);
    } catch (err) {
      toast(extractError(err), 'red');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll pending discount status so staff sees real-time approval when owner approves!
  useEffect(() => {
    if (!activeDiscountReq || activeDiscountReq.status !== 'PENDING') return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get<DiscountRequest[]>('/discounts');
        const updated = res.data.find((d) => d.id === activeDiscountReq.id);
        if (updated && updated.status !== 'PENDING') {
          setActiveDiscountReq(updated);
          toast(
            updated.status === 'APPROVED'
              ? `Owner approved your ${updated.discountPct}% discount!`
              : 'Owner rejected the custom discount request.',
            updated.status === 'APPROVED' ? 'green' : 'red'
          );
        }
      } catch {
        /* ignore */
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [activeDiscountReq, toast]);

  // Evaluate compatibility via Spring Boot backend whenever cart changes
  useEffect(() => {
    const ids = cart.map((c) => c.productId);
    if (ids.length < 2) {
      setCompat({ compatible: true, checkedCount: ids.length, issues: [] });
      return;
    }
    api
      .post<CompatCheckResponse>('/pos/check-compatibility', { productIds: ids })
      .then((res) => setCompat(res.data))
      .catch(() => {});
  }, [cart]);

  const pmap = useMemo(() => {
    const m: Record<number, Product> = {};
    for (const p of products) m[p.id] = p;
    return m;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (cat === 'All' || p.category === cat) &&
        (!q || (p.name + ' ' + p.sku + ' ' + p.specs.join(' ')).toLowerCase().includes(q))
    );
  }, [products, cat, search]);

  const addToCart = (p: Product) => {
    const existing = cart.find((c) => c.productId === p.id);
    if (p.stock === 0) return toast(`${p.shortName} is out of stock`, 'red');
    if (existing && existing.qty >= p.stock) return toast(`Only ${p.stock} ${p.shortName} in stock`, 'red');
    setCart((prev) =>
      existing
        ? prev.map((c) => (c.productId === p.id ? { ...c, qty: c.qty + 1 } : c))
        : [...prev, { key: Math.random().toString(36).slice(2, 9), productId: p.id, qty: 1, serials: [] }]
    );
  };

  const changeQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev.flatMap((line) => {
        if (line.key !== key) return [line];
        const nextQty = line.qty + delta;
        if (nextQty <= 0) return [];
        const prod = pmap[line.productId];
        if (prod && nextQty > prod.stock) {
          toast(`Only ${prod.stock} in stock`, 'red');
          return [line];
        }
        return [{ ...line, qty: nextQty, serials: line.serials.slice(0, nextQty) }];
      })
    );
  };

  const updateSerials = (key: string, serials: string[]) => {
    setCart((prev) => prev.map((c) => (c.key === key ? { ...c, serials } : c)));
  };

  const handleSwap = (issue: CompatIssue) => {
    if (!issue.suggestedSwapId) return toast(`No compatible ${issue.category} in stock`, 'red');
    const oldP = pmap[issue.badProductId];
    const newP = pmap[issue.suggestedSwapId];
    if (!newP) return;
    setCart((prev) =>
      prev.map((c) => (c.productId === issue.badProductId ? { ...c, productId: newP.id, serials: [] } : c))
    );
    toast(`Swapped ${oldP?.shortName || 'part'} → ${newP.shortName}`, 'blue');
  };

  const subtotal = useMemo(
    () => cart.reduce((s, c) => s + Number(pmap[c.productId]?.unitPrice || 0) * c.qty, 0),
    [cart, pmap]
  );

  const effectiveDiscountPct =
    mode === 'admin'
      ? ownerInstantPct
      : activeDiscountReq?.status === 'APPROVED'
      ? Number(activeDiscountReq.discountPct)
      : 0;
  const discountAmount = (subtotal * effectiveDiscountPct) / 100;
  const vatAmount = (subtotal - discountAmount) * 0.18;
  const totalAmount = subtotal - discountAmount + vatAmount;

  const visibleIssues = compat.issues.filter((i) => !dismissed.includes(i.key + i.badProductId));
  const missingSerialItems = cart.filter((c) => pmap[c.productId]?.serialTracked && c.serials.length < c.qty);

  const blockers: string[] = [];
  if (!cart.length) blockers.push('Add items to start a bill');
  if (mode === 'staff' && activeDiscountReq?.status === 'PENDING') {
    blockers.push('Waiting for owner to approve the custom discount');
  }
  if (missingSerialItems.length) {
    blockers.push(`Scan serial numbers for ${missingSerialItems.map((c) => pmap[c.productId]?.shortName).join(', ')}`);
  }

  const handleQuickCreateCustomer = async () => {
    try {
      const res = await api.post<CustomerSummary>('/customers', {
        name: qcName,
        phone: qcPhone,
        city: qcCity || 'Colombo',
      });
      setCustomers((prev) => [res.data, ...prev]);
      setSelectedCustomer(res.data);
      setQuickCreateOpen(false);
      setQcName('');
      setQcPhone('');
      setQcCity('');
      setCustQuery('');
      toast(`Customer ${res.data.name} created and attached`);
    } catch (err) {
      toast(extractError(err), 'red');
    }
  };

  const handleDiscountSubmit = async () => {
    if (mode === 'admin') {
      setOwnerInstantPct(discPct);
      setOwnerInstantReason(discReason || 'Instant Owner Discount');
      setShowDiscountForm(false);
      toast(`${discPct}% instant owner discount applied`, 'green');
      return;
    }
    try {
      const res = await api.post<DiscountRequest>('/discounts/request', {
        billRef: `#${nextBillNo}`,
        label: selectedCustomer ? `${selectedCustomer.name.split(' ')[0]}'s build` : 'Counter sale',
        customerName: selectedCustomer?.name || 'Walk-in customer',
        billSubtotal: subtotal,
        discountPct: discPct,
        reason: discReason.trim() || 'Counter price match request',
      });
      setActiveDiscountReq(res.data);
      setShowDiscountForm(false);
      toast(`${discPct}% discount request sent to Owner Approval Queue`, 'amber');
    } catch (err) {
      toast(extractError(err), 'red');
    }
  };

  const handleCompleteSale = async () => {
    if (blockers.length || submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        customerId: selectedCustomer?.id || null,
        paymentMethod: payment,
        counterNo: counterTerminal,
        discountRequestId: mode === 'staff' && activeDiscountReq?.status === 'APPROVED' ? activeDiscountReq.id : null,
        instantDiscountPct: mode === 'admin' && ownerInstantPct > 0 ? ownerInstantPct : null,
        instantDiscountReason: mode === 'admin' && ownerInstantPct > 0 ? ownerInstantReason : null,
        items: cart.map((c) => ({ productId: c.productId, qty: c.qty, serials: c.serials })),
      };
      const res = await api.post<Bill>('/pos/bills', payload);
      setCompletedBill(res.data);
      if (res.data.lowStockTriggered && res.data.lowStockTriggered.length > 0) {
        toast(`Automated low-stock email sent to owner: ${res.data.lowStockTriggered.join(', ')}`, 'red');
      }
      setCart([]);
      setSelectedCustomer(null);
      setActiveDiscountReq(null);
      setOwnerInstantPct(0);
      setOwnerInstantReason('');
      setDismissed([]);
      await loadData();
    } catch (err) {
      toast(extractError(err), 'red');
    } finally {
      setSubmitting(false);
    }
  };

  const custDigits = custQuery.replace(/\D/g, '');
  const matchingCustomers =
    custQuery.trim().length >= 2
      ? customers
          .filter(
            (c) =>
              c.name.toLowerCase().includes(custQuery.toLowerCase()) ||
              (custDigits.length >= 2 && c.phone.replace(/\D/g, '').includes(custDigits))
          )
          .slice(0, 4)
      : [];

  return (
    <div className="lg:grid lg:h-full lg:grid-cols-[minmax(0,1fr)_minmax(380px,440px)]">
      {/* Left Catalog Pane */}
      <section className="min-w-0 p-4 pb-6 sm:p-6 lg:overflow-y-auto">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-bold tracking-tight text-ink">
                {mode === 'admin' ? 'Owner POS Billing' : 'POS Billing'}
              </h1>
              {mode === 'admin' && <Badge tone="amber">Instant Discount Mode</Badge>}
            </div>
            <p className="text-sm text-slate-500">
              Bill <span className="font-semibold tabular-nums text-slate-700">#{nextBillNo}</span> · Counter {counterTerminal} ·{' '}
              {fmtDate(new Date().toISOString().slice(0, 10))}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Btn
              size="sm"
              variant="ghost"
              onClick={() => {
                // Quick demo preset showing compatibility check in action!
                const mb = products.find((p) => p.sku === 'MB-ASU-Z790E');
                const cpu = products.find((p) => p.sku === 'CPU-INT-14700K');
                const badRam = products.find((p) => p.sku === 'RAM-COR-16D4');
                const paste = products.find((p) => p.sku === 'SP-ARC-MX4');
                if (mb && cpu && badRam && paste) {
                  setCart([
                    { key: 'd1', productId: mb.id, qty: 1, serials: ['R7N0CX' + Math.floor(100000 + Math.random() * 899999)] },
                    { key: 'd2', productId: cpu.id, qty: 1, serials: ['X3B4N' + Math.floor(100000 + Math.random() * 899999)] },
                    { key: 'd3', productId: badRam.id, qty: 1, serials: ['CMK16D4-' + Math.floor(1000 + Math.random() * 8999)] },
                    { key: 'd4', productId: paste.id, qty: 1, serials: [] },
                  ]);
                  toast('Loaded sample PC build (DDR4 RAM vs DDR5 Board mismatch demo!)', 'blue');
                }
              }}
            >
              Demo PC Build
            </Btn>
            <div className="flex rounded-lg border border-line bg-white p-0.5">
              {([
                ['grid', LayoutGrid],
                ['list', ClipboardList],
              ] as const).map(([v, Icon]) => (
                <button
                  key={v}
                  onClick={() => setViewMode(v)}
                  className={cx(
                    'rounded-md p-1.5',
                    viewMode === v ? 'bg-slate-100 text-ink' : 'text-slate-400 hover:text-slate-600'
                  )}
                  aria-label={`${v} view`}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mb-3">
          <ScanBarcode size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Scan barcode or type product, SKU, socket, DDR5, ATX, 750W…"
            className={cx(inputCls, 'h-12 pl-11 text-[15px]')}
          />
        </div>

        <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {CATEGORIES.map((c) => {
            const Icon = CAT_ICON[c];
            const count = c === 'All' ? products.length : products.filter((p) => p.category === c).length;
            return (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cx(
                  'flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors',
                  cat === c ? 'border-ink bg-ink text-white' : 'border-line bg-white text-slate-600 hover:border-slate-300'
                )}
              >
                <Icon size={14} />
                {c}
                <span className="text-[11px] tabular-nums text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <Card className="p-10 text-center text-sm text-slate-400">Loading approved catalog from PostgreSQL…</Card>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center text-sm text-slate-500">
            No approved items match “{search}”. Staff-submitted items appear here once approved by the owner.
          </Card>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {filtered.map((p) => {
              const Icon = CAT_ICON[p.category] || LayoutGrid;
              const inCart = cart.find((c) => c.productId === p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  disabled={p.stock === 0}
                  className={cx(
                    'group relative flex flex-col rounded-xl border bg-white p-4 text-left transition-all hover:-translate-y-px hover:shadow-md disabled:opacity-50',
                    inCart ? 'border-brand ring-2 ring-brand/15' : 'border-line hover:border-slate-300'
                  )}
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <Icon size={18} />
                    </span>
                    <div className="flex items-center gap-1.5">
                      {p.serialTracked && (
                        <span
                          title="Serial-tracked item"
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-brand"
                        >
                          <ScanBarcode size={13} />
                        </span>
                      )}
                      <StockBadge p={p} />
                    </div>
                  </div>
                  <div className="text-[13.5px] font-semibold leading-snug text-ink">{p.name}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400">{p.sku}</div>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {p.specs.map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-end justify-between pt-3">
                    <span className="font-display text-[15px] font-bold tabular-nums text-ink">{fmt(p.unitPrice)}</span>
                    {inCart ? (
                      <span className="rounded-md bg-brand px-2 py-1 text-[11px] font-bold tabular-nums text-white">
                        {inCart.qty} in bill
                      </span>
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-brand group-hover:text-white">
                        <Plus size={16} />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <Card className="divide-y divide-line overflow-hidden">
            {filtered.map((p) => {
              const inCart = cart.find((c) => c.productId === p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink">
                      {p.name}
                      {p.serialTracked && <ScanBarcode size={13} className="shrink-0 text-brand" />}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      <span className="font-mono">{p.sku}</span> · {p.specs.join(' · ')}
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <StockBadge p={p} />
                  </div>
                  <div className="w-28 text-right text-sm font-bold tabular-nums text-ink">{fmt(p.unitPrice)}</div>
                  {inCart && <span className="rounded-md bg-brand px-1.5 py-0.5 text-[11px] font-bold text-white">{inCart.qty}</span>}
                </button>
              );
            })}
          </Card>
        )}
      </section>

      {/* Right Active Bill Drawer */}
      <aside className="flex min-w-0 flex-col border-t border-line bg-white lg:h-full lg:border-l lg:border-t-0">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Receipt size={17} className="text-slate-500" />
            <span className="font-display font-bold text-ink">Active Bill</span>
            <span className="text-sm tabular-nums text-slate-400">#{nextBillNo}</span>
          </div>
          {cart.length > 0 && (
            <button
              onClick={() => {
                setCart([]);
                setActiveDiscountReq(null);
                setOwnerInstantPct(0);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600"
            >
              Clear bill
            </button>
          )}
        </div>

        <div className="flex-1 space-y-4 px-5 py-4 lg:overflow-y-auto">
          {/* Compatibility Banner */}
          {compat.checkedCount >= 2 && (
            visibleIssues.length > 0 ? (
              visibleIssues.map((iss) => (
                <div key={iss.key} className="rounded-xl border border-rose-200 bg-rose-50 p-3.5">
                  <div className="flex gap-2.5">
                    <TriangleAlert size={18} className="mt-0.5 shrink-0 text-bad" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-rose-800">Compatibility Warning</div>
                      <p className="mt-0.5 text-[13px] leading-snug text-rose-700">{iss.message}</p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {iss.suggestedSwapId && (
                          <Btn size="sm" variant="dark" icon={ArrowRightLeft} onClick={() => handleSwap(iss)}>
                            Swap → {iss.suggestedSwapName}
                          </Btn>
                        )}
                        <Btn
                          size="sm"
                          variant="ghost"
                          onClick={() => setDismissed((d) => [...d, iss.key + iss.badProductId])}
                        >
                          Dismiss
                        </Btn>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                <CircleCheck size={18} className="shrink-0 text-ok" />
                <div className="text-[13px]">
                  <span className="font-bold text-emerald-800">All Selected Parts Compatible</span>
                  <span className="text-emerald-700"> · {compat.checkedCount} parts verified</span>
                </div>
              </div>
            )
          )}

          {/* Customer Attach / Quick Create */}
          {selectedCustomer ? (
            <div className="flex items-center gap-3 rounded-xl border border-line p-3">
              <Avatar name={selectedCustomer.name} tone="blue" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-ink">{selectedCustomer.name}</div>
                <div className="text-xs tabular-nums text-slate-500">
                  {selectedCustomer.phone} · {selectedCustomer.billCount} past bills
                </div>
              </div>
              <Btn size="sm" variant="subtle" onClick={() => setSelectedCustomer(null)}>
                Change
              </Btn>
            </div>
          ) : (
            <div className="rounded-xl border border-line p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">Customer</span>
                <button
                  onClick={() => setQuickCreateOpen((v) => !v)}
                  className="flex items-center gap-1 text-xs font-semibold text-brand hover:text-blue-700"
                >
                  {quickCreateOpen ? 'Search instead' : <><UserPlus size={13} /> Quick Create Customer</>}
                </button>
              </div>
              {quickCreateOpen ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input value={qcName} onChange={(e) => setQcName(e.target.value)} placeholder="Full name" className={inputCls} />
                  <input
                    value={qcPhone}
                    onChange={(e) => setQcPhone(e.target.value)}
                    placeholder="07X XXX XXXX"
                    className={cx(inputCls, 'tabular-nums')}
                  />
                  <input
                    value={qcCity}
                    onChange={(e) => setQcCity(e.target.value)}
                    placeholder="City (e.g. Nugegoda)"
                    className={cx(inputCls, 'sm:col-span-2')}
                  />
                  <Btn
                    size="sm"
                    icon={UserPlus}
                    className="sm:col-span-2"
                    disabled={qcName.trim().length < 2 || !/^0?7\d{8}$/.test(qcPhone.replace(/\D/g, ''))}
                    onClick={handleQuickCreateCustomer}
                  >
                    Save & Attach Customer
                  </Btn>
                </div>
              ) : (
                <div>
                  <div className="relative">
                    <Phone size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={custQuery}
                      onChange={(e) => setCustQuery(e.target.value)}
                      placeholder="Search by phone, e.g. 077 123…"
                      className={cx(inputCls, 'pl-9')}
                    />
                  </div>
                  {matchingCustomers.length > 0 && (
                    <div className="mt-1.5 overflow-hidden rounded-lg border border-line">
                      {matchingCustomers.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            setSelectedCustomer(c);
                            setCustQuery('');
                          }}
                          className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-slate-50"
                        >
                          <Avatar name={c.name} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink">{c.name}</span>
                            <span className="block text-xs tabular-nums text-slate-500">{c.phone}</span>
                          </span>
                          <span className="text-xs font-semibold text-brand">Attach</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!custQuery && (
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Attach customer for paperless serial warranty tracking.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Cart Items */}
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
              Items · {cart.reduce((s, c) => s + c.qty, 0)}
            </div>
            {cart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-slate-400">
                <ShoppingCart size={22} className="mx-auto mb-2" />
                Tap a product or click “Demo PC Build” to begin.
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((line) => {
                  const p = pmap[line.productId];
                  if (!p) return null;
                  const isBad = compat.issues.some((i) => i.badProductId === p.id);
                  return (
                    <div
                      key={line.key}
                      className={cx('rounded-xl border p-3', isBad ? 'border-rose-200 bg-rose-50/40' : 'border-line')}
                    >
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold leading-snug text-ink">{p.name}</div>
                          <div className="mt-0.5 text-xs tabular-nums text-slate-500">
                            {fmt(p.unitPrice)} each
                            {p.warrantyMonths > 0 ? ` · ${p.warrantyMonths >= 12 ? p.warrantyMonths / 12 + 'y' : p.warrantyMonths + 'm'} wty` : ''}
                          </div>
                        </div>
                        <div className="text-right text-[13px] font-bold tabular-nums text-ink">
                          {fmt(Number(p.unitPrice) * line.qty)}
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-lg border border-line">
                          <button
                            onClick={() => changeQty(line.key, -1)}
                            className="flex h-8 w-8 items-center justify-center text-slate-500 hover:text-ink"
                            aria-label="Decrease"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-7 text-center text-sm font-semibold tabular-nums">{line.qty}</span>
                          <button
                            onClick={() => changeQty(line.key, 1)}
                            className="flex h-8 w-8 items-center justify-center text-slate-500 hover:text-ink"
                            aria-label="Increase"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <button
                          onClick={() => setCart((prev) => prev.filter((x) => x.key !== line.key))}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Remove"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      {p.serialTracked && (
                        <SerialInput
                          qty={line.qty}
                          serials={line.serials}
                          onChange={(sn) => updateSerials(line.key, sn)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Discount Panel */}
          {cart.length > 0 && (
            <div>
              {mode === 'admin' && ownerInstantPct > 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink">{ownerInstantPct}% Instant Owner Discount</div>
                    <div className="truncate text-xs text-slate-500">{ownerInstantReason}</div>
                  </div>
                  <button
                    onClick={() => {
                      setOwnerInstantPct(0);
                      setOwnerInstantReason('');
                    }}
                    className="rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : activeDiscountReq ? (
                <div
                  className={cx(
                    'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5',
                    activeDiscountReq.status === 'PENDING' && 'border-amber-200 bg-amber-50',
                    activeDiscountReq.status === 'APPROVED' && 'border-emerald-200 bg-emerald-50',
                    activeDiscountReq.status === 'REJECTED' && 'border-rose-200 bg-rose-50'
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink">{activeDiscountReq.discountPct}% custom discount</div>
                    <div className="truncate text-xs text-slate-500">{activeDiscountReq.reason}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {activeDiscountReq.status === 'PENDING' && <Badge tone="amber" icon={Clock}>Pending Owner</Badge>}
                    {activeDiscountReq.status === 'APPROVED' && <Badge tone="green" icon={Check}>Approved</Badge>}
                    {activeDiscountReq.status === 'REJECTED' && <Badge tone="red" icon={X}>Rejected</Badge>}
                    <button
                      onClick={() => {
                        if (activeDiscountReq.status === 'PENDING') {
                          api.delete(`/discounts/${activeDiscountReq.id}`).catch(() => {});
                        }
                        setActiveDiscountReq(null);
                      }}
                      className="rounded p-1 text-slate-400 hover:text-slate-700"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ) : showDiscountForm ? (
                <div className="rounded-xl border border-line p-3.5">
                  <div className="mb-2.5 text-[13px] font-semibold text-ink">
                    {mode === 'admin' ? 'Apply Instant Owner Discount' : 'Request Custom Discount'}
                  </div>
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {[3, 5, 8, 10].map((v) => (
                      <button
                        key={v}
                        onClick={() => setDiscPct(v)}
                        className={cx(
                          'h-8 rounded-lg border px-3 text-xs font-semibold tabular-nums',
                          discPct === v ? 'border-brand bg-blue-50 text-brand' : 'border-line text-slate-600'
                        )}
                      >
                        {v}%
                      </button>
                    ))}
                    <div className="relative w-20">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={discPct}
                        onChange={(e) => setDiscPct(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                        className={cx(inputCls, 'h-8 pr-6 text-xs')}
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
                    </div>
                  </div>
                  <input
                    value={discReason}
                    onChange={(e) => setDiscReason(e.target.value)}
                    placeholder="Reason (e.g. full PC build, repeat customer)"
                    className={cx(inputCls, 'mb-2 h-9 text-xs')}
                  />
                  <div className="mb-3 text-xs tabular-nums text-slate-500">
                    Saves customer <span className="font-semibold text-slate-700">{fmt((subtotal * discPct) / 100)}</span> before VAT
                  </div>
                  <div className="flex gap-2">
                    <Btn size="sm" variant={mode === 'admin' ? 'primary' : 'warn'} onClick={handleDiscountSubmit}>
                      {mode === 'admin' ? 'Apply Instantly' : 'Send to Owner'}
                    </Btn>
                    <Btn size="sm" variant="subtle" onClick={() => setShowDiscountForm(false)}>
                      Cancel
                    </Btn>
                  </div>
                </div>
              ) : (
                <Btn variant="ghost" size="sm" icon={Percent} className="w-full" onClick={() => setShowDiscountForm(true)}>
                  {mode === 'admin' ? 'Apply Instant Owner Discount' : 'Request Custom Discount'}
                </Btn>
              )}
            </div>
          )}
        </div>

        {/* Totals & Checkout */}
        <div className="border-t border-line bg-slate-50/70 px-5 py-4">
          <dl className="space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd>{fmt(subtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount ({effectiveDiscountPct}%)</dt>
                <dd>− {fmt(discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <dt>VAT (18%)</dt>
              <dd>{fmt(vatAmount)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-2">
              <dt className="font-semibold text-ink">Total</dt>
              <dd className="font-display text-xl font-bold text-ink">{fmt(totalAmount)}</dd>
            </div>
          </dl>

          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {([
              ['CASH', 'Cash', Banknote],
              ['CARD', 'Card', CreditCard],
              ['TRANSFER', 'Transfer', Landmark],
            ] as const).map(([val, lbl, Icon]) => (
              <button
                key={val}
                onClick={() => setPayment(val)}
                className={cx(
                  'flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold',
                  payment === val ? 'border-ink bg-white text-ink ring-1 ring-ink' : 'border-line bg-white text-slate-500 hover:text-slate-700'
                )}
              >
                <Icon size={14} /> {lbl}
              </button>
            ))}
          </div>

          <Btn
            size="lg"
            className="mt-3 w-full"
            icon={Receipt}
            disabled={blockers.length > 0 || submitting}
            onClick={handleCompleteSale}
          >
            {submitting ? 'Committing Sale…' : 'Complete Sale & Generate Bill'}
          </Btn>

          {blockers.length > 0 && cart.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700">
              <Info size={13} className="mt-0.5 shrink-0" />
              {blockers[0]}
            </p>
          )}
        </div>
      </aside>

      {completedBill && <InvoiceModal bill={completedBill} fresh onClose={() => setCompletedBill(null)} />}
    </div>
  );
}

function SerialInput({
  qty,
  serials,
  onChange,
}: {
  qty: number;
  serials: string[];
  onChange: (next: string[]) => void;
}) {
  const [val, setVal] = useState('');
  const remaining = qty - serials.length;

  const commit = () => {
    const clean = val.trim().toUpperCase();
    if (!clean || remaining <= 0) return;
    onChange([...serials, clean]);
    setVal('');
  };

  return (
    <div className="mt-2.5 rounded-lg bg-slate-50 p-2">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
        <span className="flex items-center gap-1">
          <ScanBarcode size={12} /> Serial numbers
        </span>
        <span className={cx('tabular-nums', remaining > 0 ? 'text-amber-600' : 'text-emerald-600')}>
          {serials.length}/{qty}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {serials.map((sn, idx) => (
          <span
            key={sn + idx}
            className="inline-flex items-center gap-1 rounded-md border border-line bg-white py-0.5 pl-2 pr-1 font-mono text-[11px] text-slate-700"
          >
            {sn}
            <button
              onClick={() => onChange(serials.filter((_, i) => i !== idx))}
              className="rounded p-0.5 text-slate-400 hover:text-rose-600"
              aria-label="Remove serial"
            >
              <X size={11} />
            </button>
          </span>
        ))}
        {remaining > 0 && (
          <input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
            onBlur={commit}
            placeholder="Scan or type S/N, Enter"
            className="h-7 min-w-[140px] flex-1 rounded-md border border-dashed border-slate-300 bg-white px-2 font-mono text-[11px] focus:border-brand focus:outline-none"
          />
        )}
      </div>
    </div>
  );
}
