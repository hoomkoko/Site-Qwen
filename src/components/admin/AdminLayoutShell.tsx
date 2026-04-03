'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminTopbar from '@/components/admin/AdminTopbar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import '@/styles/admin.css';

interface AdminLayoutShellProps {
  children: React.ReactNode;
  unreadMessageCount: number;
}

export default function AdminLayoutShell({ children, unreadMessageCount }: AdminLayoutShellProps) {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      router.replace('/login');
    }
  }, [user, isAdmin, loading, router]);

  if (loading || !user || !isAdmin) return null;

  return (
    <SidebarProvider>
      <AdminSidebar unreadMessageCount={unreadMessageCount} />
      <SidebarInset>
        <AdminTopbar />
        <div className="admin-content max-w-[1600px] min-w-0 flex-1 overflow-x-hidden p-6 lg:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
