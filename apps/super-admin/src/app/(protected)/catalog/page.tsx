import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { listSuperAdminTours } from '@/lib/super-admin-data';

const supportingCatalogRoutes = [
  {
    href: '/catalog/categories',
    label: 'Categories',
    description: 'Govern category taxonomy and merchandising alignment.',
  },
  {
    href: '/catalog/destinations',
    label: 'Destinations',
    description: 'Manage destination-level discovery metadata.',
  },
  {
    href: '/catalog/locations',
    label: 'Locations',
    description: 'Control meeting and pickup source data.',
  },
] as const;

export default async function CatalogPage() {
  let tours = [] as Awaited<ReturnType<typeof listSuperAdminTours>>;

  try {
    tours = await listSuperAdminTours();
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <ControlPageHeader
            eyebrow="Catalog"
            title="Catalog control plane"
            description="Primary catalog domains are available, but live inventory data could not be loaded."
          />
          <ErrorState title="Catalog data unavailable" description={error.message} />
        </div>
      );
    }

    throw error;
  }

  const draftCount = tours.filter((tour) => tour.lifecycle === 'draft').length;
  const validatedCount = tours.filter((tour) => tour.lifecycle === 'validated').length;
  const blockedCount = tours.filter((tour) => tour.lifecycle === 'qa-blocked').length;

  return (
    <div className="workspace-page cp-catalog-page">
      <ControlPageHeader
        eyebrow="Catalog"
        title="Catalog control plane"
        description="Move inventory through a strict tour and option workflow while keeping taxonomy governance separate."
        meta={`${tours.length.toLocaleString()} tours tracked`}
        actions={
          <>
            <Link href="/catalog/tours" className="control-secondary-link">
              Tours workspace
            </Link>
            <Link href="/catalog/tours/new" className="control-primary-link">
              New tour
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Draft tours"
          value={draftCount}
          support="Need structured authoring"
          tone="warning"
        />
        <MetricBlock
          label="Validated tours"
          value={validatedCount}
          support="Ready for release review"
          tone="success"
        />
        <MetricBlock
          label="Blocked tours"
          value={blockedCount}
          support="Require quality or policy fixes"
          tone={blockedCount > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Options coverage"
          value={`${tours.reduce((acc, tour) => acc + tour.optionsCount, 0)} options`}
          support="Across active catalog"
          tone="info"
        />
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Primary catalog domains"
          description="Tours and options are first-class operational surfaces and should carry most authoring workflows."
        />

        <div className="cp-catalog-primary-grid">
          <Link href="/catalog/tours" className="cp-catalog-domain-card" data-priority="primary">
            <div>
              <span>Tours</span>
              <strong>Structured lifecycle directory</strong>
              <p>Identity, readiness, publish posture, and mapping visibility in one workspace.</p>
            </div>
            <SeverityBadge severity={blockedCount > 0 ? 'warning' : 'info'}>
              {blockedCount > 0 ? `${blockedCount} blocked` : 'stable'}
            </SeverityBadge>
          </Link>

          <Link href="/catalog/options" className="cp-catalog-domain-card" data-priority="primary">
            <div>
              <span>Options</span>
              <strong>Sellability and availability posture</strong>
              <p>Default option enforcement, pricing posture, and language/time-slot governance.</p>
            </div>
            <SeverityBadge severity="info">
              {tours.reduce((acc, tour) => acc + tour.optionsCount, 0)} options
            </SeverityBadge>
          </Link>
        </div>
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Supporting taxonomy domains"
          description="Master data domains are deliberately separated from operational authoring workflows."
        />

        <div className="cp-catalog-support-grid">
          {supportingCatalogRoutes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className="cp-catalog-domain-card"
              data-priority="supporting"
            >
              <div>
                <span>{route.label}</span>
                <strong>{route.description}</strong>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
