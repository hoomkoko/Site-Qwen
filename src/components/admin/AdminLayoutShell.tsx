'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminTopbar from '@/components/admin/AdminTopbar';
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
    <div className="admin-wrapper">
      <AdminSidebar unreadMessageCount={unreadMessageCount} />
      <main className="admin-main">
        <AdminTopbar />
        <div className="admin-content">
          {children}
        </div>
      </main>
    </div>
  );
}
