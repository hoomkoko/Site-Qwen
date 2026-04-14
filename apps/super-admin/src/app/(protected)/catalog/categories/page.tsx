import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  ControlDataTable,
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getCategoryGovernanceData } from '@/lib/super-admin-control-data';

export default async function CategoriesPage() {
  const workspace = await getCategoryGovernanceData().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Catalog / Categories"
          title="Category governance"
          description="Taxonomy and assignment posture are currently unavailable."
        />
        <ErrorState title="Category data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Catalog / Categories"
        title="Category governance"
        description="Track taxonomy health, assignment coverage, and uncategorized pressure from one governance surface."
        meta={`${workspace.categories.length} taxonomy records`}
        actions={
          <>
            <Link href="/catalog/tours" className="control-secondary-link">
              Tours workspace
            </Link>
            <Link href="/governance/audit" className="control-secondary-link">
              Audit timeline
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total categories"
          value={workspace.summary.total}
          support="Taxonomy records in scope"
          tone="info"
        />
        <MetricBlock
          label="Assignments"
          value={workspace.summary.totalAssignments}
          support="Tour-category mappings"
          tone="success"
        />
        <MetricBlock
          label="Empty categories"
          value={workspace.summary.empty}
          support="No tours currently mapped"
          tone={workspace.summary.empty > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Uncategorized tours"
          value={workspace.summary.uncategorizedTours}
          support="Needs taxonomy mapping"
          tone={workspace.summary.uncategorizedTours > 0 ? 'danger' : 'default'}
        />
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <ControlSectionHeader
            title="Category matrix"
            description="Each row shows taxonomy identity, assignment load, and governance posture."
          />
          <ControlDataTable caption="Category governance table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Slug</th>
                <th>Assignments</th>
                <th>Posture</th>
              </tr>
            </thead>
            <tbody>
              {workspace.categories.map((category) => {
                const count = category._count?.tours ?? 0;
                return (
                  <tr key={category.id}>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{category.name}</strong>
                        <span>{category.description || 'No description'}</span>
                      </div>
                    </td>
                    <td>
                      <span className="cp-governance-note">{category.slug}</span>
                    </td>
                    <td>
                      <span className="cp-governance-note">{count}</span>
                    </td>
                    <td>
                      <StatusBadge tone={count > 0 ? 'ready' : 'watch'}>
                        {count > 0 ? 'Mapped' : 'Empty'}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </ControlDataTable>
        </article>

        <article className="workspace-panel">
          <ControlSectionHeader
            title="Taxonomy cleanup"
            description="Operational actions to keep discovery and merchandising consistent."
          />
          <ul className="support-list">
            <li>Map uncategorized tours to reduce release blockers.</li>
            <li>Consolidate or retire empty categories with no strategic usage.</li>
            <li>Keep labels aligned with homepage and collection vocabulary.</li>
          </ul>
        </article>
      </section>
    </div>
  );
}
