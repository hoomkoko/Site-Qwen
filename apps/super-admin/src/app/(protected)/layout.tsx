import { SuperAdminShell } from '@/components/shell/super-admin-shell';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSuperAdminSession();

  return <SuperAdminShell session={session}>{children}</SuperAdminShell>;
}
