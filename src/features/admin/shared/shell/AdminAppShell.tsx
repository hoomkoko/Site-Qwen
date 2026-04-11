'use client';

import type { ReactNode } from 'react';

import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { useAdminCounters } from '@/features/admin/shared/hooks/use-admin-counters';
import AdminNavRail from '@/features/admin/shared/shell/AdminNavRail';
import AdminTopbarV2 from '@/features/admin/shared/shell/AdminTopbarV2';

export interface AdminAppShellProps {
  children: ReactNode;
  adminName?: string | null;
  adminRole?: string | null;
  adminRoleLabel?: string;
}

export default function AdminAppShell({
  children,
  adminName,
  adminRole,
  adminRoleLabel,
}: AdminAppShellProps) {
  const { unreadMessages, pendingBookings } = useAdminCounters();

  return (
    <SidebarProvider data-admin-shell className="bg-transparent">
      <a href="#admin-main-content" className="admin-skip-link">
        Skip to main content
      </a>
      <AdminNavRail
        unreadMessageCount={unreadMessages}
        pendingBookingCount={pendingBookings}
        adminRole={adminRole}
        className="hidden lg:flex"
      />
      <SidebarInset className="bg-transparent">
        <div className="admin-shell-frame">
          <AdminTopbarV2
            fallbackUserName={adminName}
            fallbackUserRole={adminRole}
            fallbackRoleLabel={adminRoleLabel}
          />
          <div
            id="admin-main-content"
            tabIndex={-1}
            className="admin-shell-content min-w-0 flex-1 overflow-x-hidden"
          >
            <div className="admin-shell-column">{children}</div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
