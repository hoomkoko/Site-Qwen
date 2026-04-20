import Link from 'next/link';

import {
  ControlPageHeader,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { PickupZonesEditor } from '@/components/settings/operational-masters-editor';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getOperationalMasterData } from '@/lib/super-admin-control-data';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

export default async function PickupZonesPage() {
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
          eyebrow="Settings / Pickup Zones"
          title="Pickup zones unavailable"
          description="Shared pickup-zone data could not be loaded."
        />
        <ErrorState title="Pickup zone data unavailable" description={masterData.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page cp-settings-page sa-settings-page">
      <ControlPageHeader
        eyebrow="Settings / Pickup Zones"
        title="Shared pickup zones"
        description="Manage the fixed pickup zones reused across product options and checkout."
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
          label="Configured zones"
          value={masterData.pickupZones.length}
          support="Shared zones currently available to option pickup setup"
          tone="info"
        />
        <MetricBlock
          label="Active zones"
          value={masterData.pickupZones.filter((zone) => zone.isActive).length}
          support="Selectable zones visible in Option Studio"
          tone="success"
        />
      </section>

      <PickupZonesEditor zones={masterData.pickupZones} />
    </div>
  );
}
