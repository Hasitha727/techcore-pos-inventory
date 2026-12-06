'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { api, extractError } from '@/lib/api';
import { cx } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Role, User } from '@/lib/types';
import { Avatar, Badge, Btn, Card, Field, Modal, PageHead, inputCls } from '@/components/ui';

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [modal, setModal] = useState<'new' | User | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<User[]>('/admin/users');
      setUsers(res.data);
    } catch (e) {
      toast(extractError(e), 'red');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const deactivate = async (u: User) => {
    try {
      await api.delete(`/admin/users/${u.id}`);
      toast(`${u.fullName} deactivated`, 'red');
      setConfirmId(null);
      load();
    } catch (e) {
      toast(extractError(e), 'red');
    }
  };

  return (
    <div className="mx-auto max-w-[1150px] p-4 sm:p-6">
      <PageHead
        title="User Management"
        sub={`${users.filter((u) => u.active).length} active accounts · Role-Based Access Control (RBAC)`}
        actions={
          <Btn icon={UserPlus} onClick={() => setModal('new')}>
            Create User
          </Btn>
        }
      />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                <th className="px-5 py-2.5">Name</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Last active</th>
                <th className="px-5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.fullName} size="sm" tone={u.role === 'ADMIN' ? 'navy' : 'slate'} />
                      <div>
                        <span className="font-medium text-ink">{u.fullName}</span>
                        {u.owner && <span className="ml-1.5 text-[11px] font-semibold text-amber-600">(Primary Owner)</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    {u.role === 'ADMIN' ? (
                      <Badge tone="navy" icon={ShieldCheck}>Admin</Badge>
                    ) : (
                      <Badge tone="slate">Staff</Badge>
                    )}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-600">{u.email}</td>
                  <td className="px-3 py-3">
                    {u.active ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Inactive</Badge>}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-500">{u.lastActive}</td>
                  <td className="px-5 py-3">
                    {confirmId === u.id ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="text-xs text-slate-500">Deactivate?</span>
                        <Btn size="sm" variant="danger" onClick={() => deactivate(u)}>
                          Confirm
                        </Btn>
                        <Btn size="sm" variant="subtle" onClick={() => setConfirmId(null)}>
                          Cancel
                        </Btn>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setModal(u)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-ink"
                          title="Edit user"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() =>
                            u.owner ? toast("You can't deactivate the primary owner account", 'red') : setConfirmId(u.id)
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Deactivate user"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {modal && (
        <UserModal
          user={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={async (payload) => {
            if (modal === 'new') {
              await api.post('/admin/users', payload);
              toast(`Account created for ${payload.fullName}`);
            } else {
              await api.put(`/admin/users/${modal.id}`, payload);
              toast(`${payload.fullName} updated`);
            }
            setModal(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function UserModal({
  user,
  onClose,
  onSave,
}: {
  user: User | null;
  onClose: () => void;
  onSave: (payload: { fullName: string; email: string; role: Role; active: boolean; password?: string }) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState<Role>(user?.role || 'STAFF');
  const [active, setActive] = useState(user ? user.active : true);
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const valid = fullName.trim().length > 2 && /\S+@\S+\.\S+/.test(email);

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await onSave({
        fullName: fullName.trim(),
        email: email.trim(),
        role,
        active,
        password: password.trim() || undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={user ? `Edit ${user.fullName}` : 'Create Team User'}
      subtitle={user ? user.email : 'Default password is techcore123 if left blank.'}
      onClose={onClose}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn disabled={!valid || saving} onClick={submit} icon={Check}>
            {saving ? 'Saving…' : user ? 'Save changes' : 'Create user'}
          </Btn>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Full name">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Tharindu Silva" className={inputCls} />
        </Field>
        <Field label="Work email">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@techcore.lk" className={inputCls} />
        </Field>
        <Field label={user ? 'Reset password (optional)' : 'Initial password (optional)'}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={user ? 'Leave blank to keep existing' : 'Default: techcore123'}
            className={inputCls}
          />
        </Field>
        <Field label="Role">
          <div className="grid grid-cols-2 gap-2">
            {([
              ['STAFF', 'Staff', 'POS billing, warranty lookup, submit items for approval'],
              ['ADMIN', 'Admin', 'Full control, approvals, weekly reports & user management'],
            ] as const).map(([val, title, desc]) => (
              <button
                key={val}
                type="button"
                disabled={user?.owner}
                onClick={() => setRole(val)}
                className={cx(
                  'rounded-xl border p-3 text-left',
                  role === val ? 'border-brand bg-blue-50/60 ring-1 ring-brand' : 'border-line hover:border-slate-300'
                )}
              >
                <div className="text-sm font-semibold text-ink">{title}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-slate-500">{desc}</div>
              </button>
            ))}
          </div>
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={active}
            disabled={user?.owner}
            onChange={(e) => setActive(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          Account active
        </label>
      </div>
    </Modal>
  );
}
