'use client';

import type { ReactNode } from 'react';

import AdminAppShell from '@/features/admin/shared/shell/AdminAppShell';

interface AdminLayoutShellProps {
  children: ReactNode;
  adminName?: string | null;
  adminRole?: string | null;
  adminRoleLabel?: string;
}

export default function AdminLayoutShell({
  children,
  adminName,
  adminRole,
  adminRoleLabel,
}: AdminLayoutShellProps) {
  return (
    <AdminAppShell
      adminName={adminName}
      adminRole={adminRole}
      adminRoleLabel={adminRoleLabel}
    >
      {children}
    </AdminAppShell>
  );
}
