'use client';

import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminTopbar from '@/components/admin/AdminTopbar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { useAdminCounters } from '@/features/admin/shared/hooks/use-admin-counters';

interface AdminLayoutShellProps {
  children: React.ReactNode;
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
  const { unreadMessages, pendingBookings } = useAdminCounters();

  return (
    <SidebarProvider data-admin-shell className="bg-transparent">
      <a href="#admin-main-content" className="admin-skip-link">
        Skip to main content
      </a>
      <AdminSidebar
        unreadMessageCount={unreadMessages}
        pendingBookingCount={pendingBookings}
        adminRole={adminRole}
        className="hidden lg:flex"
      />
      <SidebarInset className="bg-transparent">
        <AdminTopbar
          fallbackUserName={adminName}
          fallbackUserRole={adminRole}
          fallbackRoleLabel={adminRoleLabel}
        />
        <div id="admin-main-content" className="min-w-0 flex-1 overflow-x-hidden p-6 lg:p-8">
          <div className="mx-auto flex max-w-[1600px] min-w-0 flex-col gap-6">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
