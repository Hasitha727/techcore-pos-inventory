'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell, Boxes, ChevronLeft, ChevronRight, ClipboardList, Cpu, LayoutDashboard,
  Lock, LogOut, Mail, Menu, Package, Percent, Phone, ScanBarcode, Search,
  ShieldCheck, ShoppingCart, Store, Truck, UserCog, X, type LucideIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { cx, fmt } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import type { CustomerSummary, DiscountRequest, EmailAlertLog, Product, WarrantyItem } from '@/lib/types';
import { Avatar, Badge, CAT_ICON, inputCls } from './ui';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  badgeTone?: 'amber' | 'red';
  adminOnly?: boolean;
}

export function PortalShell({
  portal,
  children,
}: {
  portal: 'staff' | 'admin';
  children: React.ReactNode;
}) {
  const { user, counterTerminal, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Global search state
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchRes, setSearchRes] = useState<{
    products: Product[];
    serials: WarrantyItem[];
    customers: CustomerSummary[];
  } | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<{
    pendingItems: Product[];
    pendingDiscounts: DiscountRequest[];
    alerts: EmailAlertLog[];
    lowStockCount: number;
    totalBadge: number;
  }>({ pendingItems: [], pendingDiscounts: [], alerts: [], lowStockCount: 0, totalBadge: 0 });
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setNotifs(res.data))
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement?.tagName || '')))) {
        e.preventDefault();
        searchRef.current?.querySelector('input')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setSearchRes(null);
      return;
    }
    const t = setTimeout(() => {
      api
        .get('/search', { params: { q: trimmed } })
        .then((res) => setSearchRes(res.data))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  const pendingTotal = notifs.pendingItems.length + notifs.pendingDiscounts.length;

  const navItems: NavItem[] =
    portal === 'staff'
      ? [
          { href: '/staff/dashboard', label: 'Staff Dashboard', icon: LayoutDashboard },
          { href: '/staff/pos', label: 'POS Billing', icon: ShoppingCart },
          { href: '/staff/inventory', label: 'Inventory Lookup', icon: Boxes, badge: notifs.pendingItems.length, badgeTone: 'amber' },
          { href: '/staff/customers', label: 'Customers & Warranty', icon: ShieldCheck },
          { href: '/staff/reorders', label: 'Low Stock & Reorders', icon: Truck, badge: notifs.lowStockCount, badgeTone: 'red' },
          { href: '/staff/ops', label: 'Damages & Shift Notes', icon: ClipboardList },
          { href: '/staff/restricted', label: 'Admin Dashboard', icon: Lock, adminOnly: true },
        ]
      : [
          { href: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard, badge: pendingTotal, badgeTone: 'amber' },
          { href: '/admin/pos', label: 'Owner POS Billing', icon: ShoppingCart },
          { href: '/admin/inventory', label: 'Inventory & Approvals', icon: Boxes, badge: notifs.pendingItems.length, badgeTone: 'amber' },
          { href: '/admin/reorders', label: 'Reorders & Email Alerts', icon: Truck, badge: notifs.lowStockCount, badgeTone: 'red' },
          { href: '/admin/damages', label: 'RMA & Business Notes', icon: ClipboardList },
          { href: '/admin/customers', label: 'Customers & Sales Audit', icon: ShieldCheck },
          { href: '/admin/users', label: 'User Management', icon: UserCog },
        ];

  const handleSignOut = () => {
    logout();
    router.push(portal === 'admin' ? '/admin/login' : '/staff/login');
  };

  const noSearchHits =
    searchRes && !searchRes.products.length && !searchRes.serials.length && !searchRes.customers.length;

  return (
    <div className="flex h-screen overflow-hidden bg-canvas text-slate-800">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={cx(
          'no-print fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-800 bg-ink text-slate-300 transition-all duration-200 lg:static lg:translate-x-0',
          collapsed ? 'lg:w-[76px]' : 'lg:w-[256px]',
          'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className={cx('flex h-16 items-center gap-2.5 px-4', collapsed && 'lg:justify-center lg:px-0')}>
          <div
            className={cx(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
              portal === 'admin' ? 'bg-amber-400 text-ink' : 'bg-brand text-white'
            )}
          >
            <Cpu size={19} strokeWidth={2.4} />
          </div>
          <div className={cx('min-w-0', collapsed && 'lg:hidden')}>
            <div className="font-display text-[15px] font-bold leading-tight text-white">TechCore</div>
            <div className="text-[11px] text-slate-400">
              {portal === 'admin' ? 'Owner Portal · Unity Plaza' : `Counter ${counterTerminal} · Unity Plaza`}
            </div>
          </div>
          <button
            className="ml-auto rounded-md p-1 text-slate-400 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className={cx('px-3 pb-2', collapsed && 'lg:hidden')}>
          <div
            className={cx(
              'inline-flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-semibold',
              portal === 'admin'
                ? 'bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30'
                : 'bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/30'
            )}
          >
            <span>{portal === 'admin' ? 'ADMIN / OWNER PORTAL' : 'STAFF COUNTER PORTAL'}</span>
            <span className="h-2 w-2 rounded-full bg-ok" />
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={item.label}
                className={cx(
                  'group relative flex h-11 w-full items-center gap-3 rounded-lg px-3 text-[13.5px] font-medium transition-colors',
                  active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100',
                  collapsed && 'lg:justify-center lg:px-0'
                )}
              >
                {active && (
                  <span
                    className={cx(
                      'absolute bottom-2 left-0 top-2 w-[3px] rounded-r',
                      portal === 'admin' ? 'bg-amber-400' : 'bg-brand'
                    )}
                  />
                )}
                <Icon size={18} strokeWidth={2} className="shrink-0" />
                <span className={cx('truncate', collapsed && 'lg:hidden')}>{item.label}</span>
                {item.adminOnly ? (
                  <Lock size={13} className={cx('ml-auto shrink-0 text-slate-500', collapsed && 'lg:hidden')} />
                ) : (
                  item.badge !== undefined &&
                  item.badge > 0 && (
                    <span
                      className={cx(
                        'ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                        item.badgeTone === 'red' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-400/20 text-amber-300',
                        collapsed && 'lg:absolute lg:right-1.5 lg:top-1 lg:ml-0'
                      )}
                    >
                      {item.badge}
                    </span>
                  )
                )}
              </Link>
            );
          })}
        </nav>

        <div className={cx('border-t border-slate-800 p-3', collapsed && 'lg:px-2')}>
          <div className={cx('mb-2 rounded-lg bg-slate-800/60 p-3 text-[11px] leading-relaxed text-slate-400', collapsed && 'lg:hidden')}>
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-200">
              <Store size={13} /> Shift 08:30 AM – 07:30 PM
            </div>
            No. 44, Unity Plaza, Colombo 04
          </div>
          {user?.role === 'ADMIN' && !collapsed && (
            <Link
              href={portal === 'admin' ? '/staff/pos' : '/admin/dashboard'}
              className="mb-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {portal === 'admin' ? 'Switch to Staff Portal' : 'Back to Admin Portal'}
            </Link>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white lg:flex"
          >
            {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> Collapse sidebar</>}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <div ref={searchRef} className="relative min-w-0 max-w-xl flex-1">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search SKU, Serial No, or Customer Phone..."
              className={cx(inputCls, 'h-10 bg-slate-50 pl-10 pr-14')}
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-white px-1.5 font-mono text-[10px] text-slate-400 sm:block">
              ⌘K
            </kbd>

            {searchOpen && searchRes && (
              <div className="absolute left-0 right-0 top-12 z-30 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
                {noSearchHits && (
                  <div className="px-4 py-6 text-center text-sm text-slate-500">
                    No SKU, serial or phone matches “{q}”.
                  </div>
                )}
                {searchRes.products.length > 0 && (
                  <div className="border-b border-line py-1.5 last:border-0">
                    <div className="px-4 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      Products
                    </div>
                    {searchRes.products.map((p) => {
                      const Icon = CAT_ICON[p.category] || Package;
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSearchOpen(false);
                            setQ('');
                            router.push(`/${portal}/inventory?q=${encodeURIComponent(p.sku)}`);
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-slate-50"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                            <Icon size={15} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                            <span className="block font-mono text-xs text-slate-500">{p.sku}</span>
                          </span>
                          <span className="text-xs font-semibold tabular-nums text-slate-700">{fmt(p.unitPrice)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {searchRes.serials.length > 0 && (
                  <div className="border-b border-line py-1.5 last:border-0">
                    <div className="px-4 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      Serial Numbers & Warranty
                    </div>
                    {searchRes.serials.map((s) => (
                      <button
                        key={s.serialNumber}
                        onClick={() => {
                          setSearchOpen(false);
                          setQ('');
                          router.push(`/${portal}/customers?serial=${encodeURIComponent(s.serialNumber)}`);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-slate-50"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand">
                          <ScanBarcode size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-mono text-sm font-medium text-ink">{s.serialNumber}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {s.productName} · {s.customerName}
                          </span>
                        </span>
                        <Badge tone={s.active ? 'green' : 'red'}>{s.active ? 'Active' : 'Expired'}</Badge>
                      </button>
                    ))}
                  </div>
                )}
                {searchRes.customers.length > 0 && (
                  <div className="py-1.5">
                    <div className="px-4 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      Customers
                    </div>
                    {searchRes.customers.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSearchOpen(false);
                          setQ('');
                          router.push(`/${portal}/customers?id=${c.id}`);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-slate-50"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                          <Phone size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink">{c.name}</span>
                          <span className="block text-xs tabular-nums text-slate-500">
                            {c.phone} · {c.city}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg p-2.5 text-slate-600 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell size={19} />
                {notifs.totalBadge > 0 && (
                  <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-bad px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-white">
                    {notifs.totalBadge}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed left-4 right-4 top-16 z-30 overflow-hidden rounded-xl border border-line bg-white shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-96">
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <span className="font-display text-sm font-bold text-ink">Notifications</span>
                    <Badge tone="slate">{notifs.totalBadge} active</Badge>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    <div className="px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      Pending Admin Approval
                    </div>
                    {notifs.pendingItems.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setNotifOpen(false);
                          router.push(portal === 'admin' ? '/admin/dashboard' : '/staff/inventory');
                        }}
                        className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                          <Package size={15} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">New item: {p.shortName}</span>
                          <span className="block text-xs text-slate-500">Submitted by {p.submittedBy || 'Staff'}</span>
                        </span>
                      </button>
                    ))}
                    {notifs.pendingDiscounts.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => {
                          setNotifOpen(false);
                          router.push(portal === 'admin' ? '/admin/dashboard' : '/staff/pos');
                        }}
                        className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                          <Percent size={15} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">
                            {d.discountPct}% discount · {d.label}
                          </span>
                          <span className="block text-xs text-slate-500">Requested by {d.requestedBy}</span>
                        </span>
                      </button>
                    ))}
                    {!notifs.pendingItems.length && !notifs.pendingDiscounts.length && (
                      <div className="px-4 py-2 text-xs text-slate-400">Nothing waiting for approval.</div>
                    )}

                    <div className="px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                      Automated Low-Stock Email Alerts
                    </div>
                    {notifs.alerts.slice(0, 4).map((a) => (
                      <button
                        key={a.id}
                        onClick={() => {
                          setNotifOpen(false);
                          router.push(portal === 'admin' ? '/admin/reorders' : '/staff/reorders');
                        }}
                        className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                          <Mail size={15} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">{a.subject}</span>
                          <span className="block text-xs text-slate-500">
                            {a.recipientEmail} · {a.sentAt}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden h-8 w-px bg-line sm:block" />
            <div className="flex items-center gap-2.5 pl-1">
              <Avatar name={user?.fullName || 'User'} tone={portal === 'admin' ? 'navy' : 'blue'} />
              <div className="hidden leading-tight md:block">
                <div className="text-sm font-semibold text-ink">{user?.fullName || 'Staff'}</div>
                <div className="text-[11px] text-slate-500">
                  {user?.owner ? 'Owner · Admin' : user?.role === 'ADMIN' ? 'Admin' : `Counter ${counterTerminal} Staff`}
                </div>
              </div>
              <button
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="ml-1 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="view-in h-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
