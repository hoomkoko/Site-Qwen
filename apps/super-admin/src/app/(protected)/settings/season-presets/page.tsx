import Link from 'next/link';

import {
  ControlPageHeader,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { SeasonPresetsEditor } from '@/components/settings/operational-masters-editor';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getOperationalMasterData } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

export default async function SeasonPresetsPage() {
  await requireSuperAdminSurfaceAccess('settings');

  const masterData = await getOperationalMasterData().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (masterData instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Settings / Season Presets"
          title="Season presets unavailable"
          description="Global season-preset data could not be loaded."
        />
        <ErrorState title="Season preset data unavailable" description={masterData.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page cp-settings-page sa-settings-page">
      <ControlPageHeader
        eyebrow="Settings / Season Presets"
        title="Global season presets"
        description="Maintain reusable winter, spring, summer, and autumn defaults for scheduling reuse."
        actions={
          <>
            <Link href="/settings/season-plans" className="control-secondary-link">
              Season plans
            </Link>
            <Link href="/settings/age-ranges" className="control-secondary-link">
              Age ranges
            </Link>
            <Link href="/settings" className="control-secondary-link">
              Settings
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Configured presets"
          value={masterData.seasonPresets.length}
          support="Global presets available for option season planning"
          tone="info"
        />
        <MetricBlock
          label="Active presets"
          value={masterData.seasonPresets.filter((preset) => preset.isActive).length}
          support="Presets currently selectable in Option Studio"
          tone="success"
        />
      </section>

      <SeasonPresetsEditor presets={masterData.seasonPresets} />
    </div>
  );
}
