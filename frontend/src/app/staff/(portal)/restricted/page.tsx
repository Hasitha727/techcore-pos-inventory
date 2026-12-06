'use client';

import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { Btn, Card } from '@/components/ui';

export default function StaffRestrictedPage() {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <Lock size={22} />
        </div>
        <h2 className="font-display text-lg font-bold text-ink">Owner-Only Access</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          This area (Admin Dashboard, Approvals, Weekly Reports &amp; User Management) is restricted to shop owners and administrators under Role-Based Access Control (RBAC).
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/staff/dashboard">
            <Btn variant="ghost" icon={ArrowLeft}>
              Back to Staff Dashboard
            </Btn>
          </Link>
          <Link href="/admin/login">
            <Btn variant="dark" icon={ShieldCheck}>
              Switch to Admin Login
            </Btn>
          </Link>
        </div>
      </Card>
    </div>
  );
}
