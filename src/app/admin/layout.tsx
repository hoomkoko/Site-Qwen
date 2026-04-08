import '@/styles/admin.css';
import { prisma } from '@/lib/prisma';
import AdminLayoutShell from '@/components/admin/AdminLayoutShell';
import AdminProviders from '@/features/admin/shared/providers/AdminProviders';
import { getAdminRoleLabel } from '@/features/admin/shared/utils/permissions';
import { requireAdminPageAccess } from '@/features/admin/shared/utils/require-admin-page-access';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const adminUser = await requireAdminPageAccess();
  let unreadMessageCount = 0;
  try {
    unreadMessageCount = await prisma.contactMessage.count({ where: { isRead: false } });
  } catch {
    // DB may be unavailable during build
  }

  return (
    <AdminProviders>
      <AdminLayoutShell
        unreadMessageCount={unreadMessageCount}
        adminName={adminUser.name ?? adminUser.email ?? 'Admin'}
        adminRole={adminUser.role}
        adminRoleLabel={getAdminRoleLabel(adminUser.role)}
      >
        {children}
      </AdminLayoutShell>
    </AdminProviders>
  );
}
