import { DevAxeAudit } from '@/components/a11y/dev-axe-audit';
import { SuperAdminShell } from '@/components/shell/super-admin-shell';
import { SuperAdminTelemetryProvider } from '@/components/telemetry/super-admin-telemetry';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSuperAdminSession();

  return (
    <SuperAdminTelemetryProvider>
      <DevAxeAudit />
      <SuperAdminShell session={session}>{children}</SuperAdminShell>
    </SuperAdminTelemetryProvider>
  );
}
