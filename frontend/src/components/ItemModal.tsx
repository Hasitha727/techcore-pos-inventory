'use client';

import React, { useState } from 'react';
import { Check, CircuitBoard, Plus, Send } from 'lucide-react';
import { CATEGORIES, cx } from '@/lib/format';
import type { Product, Role } from '@/lib/types';
import { Btn, Field, Modal, inputCls } from './ui';

export function ItemModal({
  role,
  product,
  onClose,
  onSave,
}: {
  role: Role;
  product: Product | null;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: product?.name || '',
    category: product?.category || 'GPUs',
    sku: product?.sku || '',
    unitPrice: product ? String(product.unitPrice) : '',
    stock: product ? String(product.stock) : '2',
    reorderLevel: product ? String(product.reorderLevel) : '2',
    warrantyMonths: product ? String(product.warrantyMonths) : '36',
    serialTracked: product ? product.serialTracked : true,
    socket: product?.compat?.socket || '',
    ramType: product?.compat?.ramType || '',
    formFactor: product?.compat?.formFactor || '',
    maxFormFactor: product?.compat?.maxFormFactor || '',
    watt: product?.compat?.watt ? String(product.compat.watt) : '',
    tdp: product?.compat?.tdp ? String(product.compat.tdp) : '',
    extra: product?.specs?.join(', ') || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const val = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((prev) => ({ ...prev, [k]: val }));
  };

  const valid = form.name.trim().length > 3 && Number(form.unitPrice) > 0;
  const needSocket = ['CPUs', 'Motherboards'].includes(form.category);
  const needRam = ['Motherboards', 'RAM'].includes(form.category);
  const needBoardFf = form.category === 'Motherboards';
  const needCaseFf = form.category === 'Cases';
  const needWatt = form.category === 'PSUs';
  const needTdp = ['CPUs', 'GPUs'].includes(form.category);

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      const compat: Record<string, unknown> = {};
      const specs: string[] = [];
      if (form.socket) { compat.socket = form.socket; specs.push(form.socket); }
      if (form.ramType) { compat.ramType = form.ramType; specs.push(form.ramType); }
      if (form.formFactor) { compat.formFactor = form.formFactor; specs.push(form.formFactor); }
      if (form.maxFormFactor) { compat.maxFormFactor = form.maxFormFactor; specs.push(form.maxFormFactor); }
      if (form.watt) { compat.watt = Number(form.watt); specs.push(form.watt + 'W'); }
      if (form.tdp) { compat.tdp = Number(form.tdp); }
      form.extra
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => {
          if (!specs.includes(s)) specs.push(s);
        });

      await onSave({
        name: form.name.trim(),
        category: form.category,
        sku: form.sku.trim() || null,
        unitPrice: Number(form.unitPrice),
        stock: Number(form.stock || 0),
        reorderLevel: Number(form.reorderLevel || 2),
        warrantyMonths: Number(form.warrantyMonths || 0),
        serialTracked: form.serialTracked,
        specs: specs.slice(0, 4),
        compat,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      wide
      title={product ? `Edit ${product.shortName}` : role === 'ADMIN' ? 'Add Direct to Catalog' : 'Submit New Item'}
      subtitle={
        product
          ? product.sku
          : role === 'ADMIN'
          ? 'Goes live immediately in POS because you are signed in as Admin.'
          : 'Submitted items enter the Pending Admin Approval queue before they can be sold.'
      }
      onClose={onClose}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            disabled={!valid || saving}
            onClick={submit}
            icon={product ? Check : role === 'ADMIN' ? Plus : Send}
          >
            {saving
              ? 'Saving…'
              : product
              ? 'Save changes'
              : role === 'ADMIN'
              ? 'Add to catalog'
              : 'Submit for Owner Approval'}
          </Btn>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Product name" className="sm:col-span-2">
          <input
            value={form.name}
            onChange={set('name')}
            placeholder="e.g. Gigabyte RTX 4070 Ti Super Eagle OC 16GB"
            className={inputCls}
          />
        </Field>
        <Field label="Category">
          <select value={form.category} onChange={set('category')} className={inputCls}>
            {CATEGORIES.slice(1).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="SKU" hint="Leave blank to auto-generate">
          <input
            value={form.sku}
            onChange={set('sku')}
            placeholder="Auto-generated"
            className={cx(inputCls, 'font-mono text-xs')}
          />
        </Field>
        <Field label="Unit selling price (LKR)">
          <input
            type="number"
            value={form.unitPrice}
            onChange={set('unitPrice')}
            placeholder="0"
            className={cx(inputCls, 'tabular-nums')}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Opening stock">
            <input type="number" value={form.stock} onChange={set('stock')} className={cx(inputCls, 'tabular-nums')} />
          </Field>
          <Field label="Reorder level">
            <input
              type="number"
              value={form.reorderLevel}
              onChange={set('reorderLevel')}
              className={cx(inputCls, 'tabular-nums')}
            />
          </Field>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-line bg-slate-50/60 p-4">
        <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
          <CircuitBoard size={15} className="text-brand" />
          Compatibility specs <span className="font-normal text-slate-500">· used by the live POS Compatibility Engine</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {needSocket && (
            <Field label="CPU Socket">
              <select value={form.socket} onChange={set('socket')} className={inputCls}>
                <option value="">Select</option>
                {['LGA1700', 'LGA1851', 'AM4', 'AM5'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          )}
          {needRam && (
            <Field label="Memory Generation">
              <select value={form.ramType} onChange={set('ramType')} className={inputCls}>
                <option value="">Select</option>
                {['DDR4', 'DDR5', 'DDR4 SO-DIMM', 'DDR5 SO-DIMM'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          )}
          {needBoardFf && (
            <Field label="Motherboard Form Factor">
              <select value={form.formFactor} onChange={set('formFactor')} className={inputCls}>
                <option value="">Select</option>
                {['ATX', 'mATX', 'ITX'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          )}
          {needCaseFf && (
            <Field label="Max Supported Form Factor">
              <select value={form.maxFormFactor} onChange={set('maxFormFactor')} className={inputCls}>
                <option value="">Select</option>
                {['ATX', 'mATX', 'ITX'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          )}
          {needWatt && (
            <Field label="Rated Wattage (W)">
              <input type="number" value={form.watt} onChange={set('watt')} placeholder="750" className={inputCls} />
            </Field>
          )}
          {needTdp && (
            <Field label="Peak Power Draw / TDP (W)">
              <input type="number" value={form.tdp} onChange={set('tdp')} placeholder="220" className={inputCls} />
            </Field>
          )}
          <Field
            label="Additional Specs"
            hint="Comma separated"
            className={cx(!(needSocket || needRam || needBoardFf || needCaseFf || needWatt || needTdp) && 'sm:col-span-2')}
          >
            <input
              value={form.extra}
              onChange={set('extra')}
              placeholder="12GB GDDR6X, PCIe 4.0"
              className={inputCls}
            />
          </Field>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.serialTracked}
              onChange={set('serialTracked')}
              className="h-4 w-4 rounded border-slate-300 accent-blue-600"
            />
            Track serial numbers
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            Warranty
            <input
              type="number"
              value={form.warrantyMonths}
              onChange={set('warrantyMonths')}
              className={cx(inputCls, 'h-8 w-20 tabular-nums')}
            />
            months
          </label>
        </div>
      </div>
    </Modal>
  );
}
