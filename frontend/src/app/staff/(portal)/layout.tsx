'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { PortalShell } from '@/components/PortalShell';

export default function StaffPortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/staff/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas text-sm text-slate-500">
        Loading Staff Counter Portal…
      </div>
    );
  }

  return <PortalShell portal="staff">{children}</PortalShell>;
}
