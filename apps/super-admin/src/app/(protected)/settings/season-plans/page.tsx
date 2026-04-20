import Link from 'next/link';

import {
  ControlPageHeader,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { SeasonPlansEditor } from '@/components/settings/operational-masters-editor';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getOperationalMasterData } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

export default async function SeasonPlansPage() {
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
          eyebrow="Settings / Season Plans"
          title="Season plans unavailable"
          description="Reusable season-plan data could not be loaded."
        />
        <ErrorState title="Season plan data unavailable" description={masterData.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page cp-settings-page sa-settings-page">
      <ControlPageHeader
        eyebrow="Settings / Season Plans"
        title="Shared season plans"
        description="Define reusable date windows shared across options while keeping slots and capacity at option level."
        actions={
          <>
            <Link href="/settings/season-presets" className="control-secondary-link">
              Season presets
            </Link>
            <Link href="/settings/pickup-zones" className="control-secondary-link">
              Pickup zones
            </Link>
            <Link href="/settings" className="control-secondary-link">
              Settings
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Configured plans"
          value={masterData.datePlans.length}
          support="Reusable season plans available to option scheduling"
          tone="info"
        />
        <MetricBlock
          label="Active plans"
          value={masterData.datePlans.filter((plan) => plan.isActive).length}
          support="Season plans currently selectable in Option Studio"
          tone="success"
        />
      </section>

      <SeasonPlansEditor plans={masterData.datePlans} />
    </div>
  );
}
