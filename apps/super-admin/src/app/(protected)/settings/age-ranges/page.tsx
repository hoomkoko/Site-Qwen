import Link from 'next/link';

import {
  ControlPageHeader,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { AgeRangesEditor } from '@/components/settings/operational-masters-editor';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getOperationalMasterData } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

export default async function AgeRangesPage() {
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
          eyebrow="Settings / Age Ranges"
          title="Age ranges unavailable"
          description="Global traveler age-band data could not be loaded."
        />
        <ErrorState title="Age-range data unavailable" description={masterData.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page cp-settings-page sa-settings-page">
      <ControlPageHeader
        eyebrow="Settings / Age Ranges"
        title="Global age ranges"
        description="Configure traveler age bands once and reuse them across option pricing setup."
        actions={
          <>
            <Link href="/settings/season-presets" className="control-secondary-link">
              Season presets
            </Link>
            <Link href="/settings/season-plans" className="control-secondary-link">
              Season plans
            </Link>
            <Link href="/settings" className="control-secondary-link">
              Settings
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Configured bands"
          value={masterData.ageRanges.length}
          support="Global traveler bands available to option authoring"
          tone="info"
        />
        <MetricBlock
          label="Active bands"
          value={masterData.ageRanges.filter((range) => range.isActive).length}
          support="Age bands currently selectable in Option Studio"
          tone="success"
        />
      </section>

      <AgeRangesEditor ageRanges={masterData.ageRanges} />
    </div>
  );
}
