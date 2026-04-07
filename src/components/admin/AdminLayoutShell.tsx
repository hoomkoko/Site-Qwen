'use client';

import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminTopbar from '@/components/admin/AdminTopbar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';

interface AdminLayoutShellProps {
  children: React.ReactNode;
  unreadMessageCount: number;
  adminName?: string | null;
  adminRole?: string | null;
  adminRoleLabel?: string;
}

export default function AdminLayoutShell({
  children,
  unreadMessageCount,
  adminName,
  adminRole,
  adminRoleLabel,
}: AdminLayoutShellProps) {
  return (
    <SidebarProvider>
      <AdminSidebar unreadMessageCount={unreadMessageCount} adminRole={adminRole} />
      <SidebarInset>
        <AdminTopbar fallbackUserName={adminName} fallbackRoleLabel={adminRoleLabel} />
        <div className="max-w-[1600px] min-w-0 flex-1 overflow-x-hidden p-6 lg:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
