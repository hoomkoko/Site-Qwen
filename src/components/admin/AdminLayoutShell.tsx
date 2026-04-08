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
    <SidebarProvider data-admin-shell className="bg-slate-50/70">
      <AdminSidebar unreadMessageCount={unreadMessageCount} adminRole={adminRole} />
      <SidebarInset className="bg-slate-50/70">
        <AdminTopbar fallbackUserName={adminName} fallbackRoleLabel={adminRoleLabel} />
        <div className="min-w-0 flex-1 overflow-x-hidden p-6 lg:p-8">
          <div className="mx-auto flex max-w-[1600px] min-w-0 flex-col gap-6">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
