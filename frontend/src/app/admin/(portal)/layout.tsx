'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { PortalShell } from '@/components/PortalShell';
import { Btn, Card } from '@/components/ui';

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/admin/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas text-sm text-slate-500">
        Loading Admin Portal…
      </div>
    );
  }

  if (user.role !== 'ADMIN') {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas p-6">
        <Card className="max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Lock size={22} />
          </div>
          <h2 className="font-display text-lg font-bold text-ink">Owner-Only Access</h2>
          <p className="mt-2 text-sm text-slate-500">
            You are signed in as <b>{user.fullName} (Staff)</b>. Only Admin accounts can access the Owner Portal.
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

  return <PortalShell portal="admin">{children}</PortalShell>;
}
