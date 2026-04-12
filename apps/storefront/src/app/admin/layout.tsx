import '@/styles/admin.css';
import AdminLayoutShell from '@/components/admin/AdminLayoutShell';
import AdminProviders from '@/features/admin/shared/providers/AdminProviders';
import { getAdminRoleLabel } from '@/features/admin/shared/utils/permissions';
import { requireAdminPageAccess } from '@/features/admin/shared/utils/require-admin-page-access';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const adminUser = await requireAdminPageAccess();

  return (
    <AdminProviders>
      <script
        dangerouslySetInnerHTML={{
          __html:
            "document.documentElement.setAttribute('data-admin-surface','true');document.body&&document.body.setAttribute('data-admin-surface','true');",
        }}
      />
      <AdminLayoutShell
        adminName={adminUser.name ?? adminUser.email ?? 'Admin'}
        adminRole={adminUser.role}
        adminRoleLabel={getAdminRoleLabel(adminUser.role)}
      >
        {children}
      </AdminLayoutShell>
    </AdminProviders>
  );
}
