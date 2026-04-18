import { ControlPageHeader, ErrorState } from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError, getAdminGatewayBaseUrl } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import {
  getFeatureFlagGovernanceData,
  getSettingsWorkspaceData,
} from '@/lib/super-admin-control-data';
import { SettingsWorkspace, isSettingsTabId, type SettingsTabId } from '@/components/settings';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
  }>;
}) {
  await requireSuperAdminSurfaceAccess('settings');

  const params = await searchParams;
  const initialTab: SettingsTabId = isSettingsTabId(params.tab) ? params.tab : 'workspace';

  const [workspace, featureFlags] = await Promise.all([
    getSettingsWorkspaceData().catch((error) => {
      if (error instanceof AdminGatewayError) {
        return error;
      }

      throw error;
    }),
    getFeatureFlagGovernanceData().catch(() => null),
  ]);

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Settings"
          title="Workspace settings"
          description="System-wide configuration data is currently unavailable."
        />
        <ErrorState title="Settings data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <SettingsWorkspace
      workspace={workspace}
      featureFlags={featureFlags}
      gatewayOrigin={getAdminGatewayBaseUrl()}
      initialTab={initialTab}
    />
  );
}
