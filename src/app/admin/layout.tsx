import { prisma } from '@/lib/prisma';
import AdminLayoutShell from '@/components/admin/AdminLayoutShell';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let unreadMessageCount = 0;
  try {
    unreadMessageCount = await prisma.contactMessage.count({ where: { isRead: false } });
  } catch {
    // DB may be unavailable during build
  }

  return (
    <AdminLayoutShell unreadMessageCount={unreadMessageCount}>
      {children}
    </AdminLayoutShell>
  );
}
