'use client';

import React, { Suspense } from 'react';
import { CustomersWorkspace } from '@/components/CustomersWorkspace';

export default function StaffCustomersPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-400">Loading customers…</div>}>
      <CustomersWorkspace isAdmin={false} />
    </Suspense>
  );
}
