import { DevAxeAudit } from '@/components/a11y/dev-axe-audit';
import { SuperAdminShell } from '@/components/shell/super-admin-shell';
import { SuperAdminTelemetryProvider } from '@/components/telemetry/super-admin-telemetry';
import { ControlPageHeader, ErrorState } from '@/components/ui/control-plane-primitives';
import { AdminGatewayError, getAdminGatewayBaseUrl } from '@/lib/admin-gateway';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';

function AdminGatewayFailure({ error }: { error: AdminGatewayError }) {
  const isProduction = process.env.NODE_ENV === 'production';

  return (
    <SuperAdminTelemetryProvider>
      <DevAxeAudit />
      <main id="main-content" className="control-main-scroll" tabIndex={-1}>
        <div className="cp-page cp-page-shell">
          <ControlPageHeader
            eyebrow="Gateway"
            title="Super-admin cannot reach the storefront gateway"
            description="The protected admin shell is available, but the session check could not be completed. This prevents reviews, media, and other protected workflows from loading with a production Server Components 500."
            meta={
              isProduction
                ? `Status ${error.status}`
                : `${error.status} from ${getAdminGatewayBaseUrl()}`
            }
          />
          <ErrorState
            title="Gateway request failed"
            description={
              isProduction
                ? 'The storefront admin gateway could not complete this request.'
                : error.message
            }
            actions={
              <a className="control-secondary-link" href="/login">
                Return to login
              </a>
            }
          />
        </div>
      </main>
    </SuperAdminTelemetryProvider>
  );
}

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  let session: Awaited<ReturnType<typeof requireSuperAdminSession>>;

  try {
    session = await requireSuperAdminSession();
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return <AdminGatewayFailure error={error} />;
    }

    throw error;
  }

  return (
    <SuperAdminTelemetryProvider>
      <DevAxeAudit />
      <SuperAdminShell session={session}>{children}</SuperAdminShell>
    </SuperAdminTelemetryProvider>
  );
}
