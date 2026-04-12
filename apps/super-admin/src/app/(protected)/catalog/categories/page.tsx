import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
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
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Catalog · Categories</span>
            <h1>Category governance</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to load category
            taxonomy and usage.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Catalog · Categories</span>
          <h1>Category governance</h1>
        </div>
        <p className="workspace-copy">
          Keep taxonomy stable across discovery, merchandising, and release workflows. Category
          coverage and uncategorized inventory are tracked here.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total categories</span>
          <strong>{workspace.summary.total}</strong>
          <small>Taxonomy records currently available for tours.</small>
        </article>
        <article className="metric-tile">
          <span>Assignments</span>
          <strong>{workspace.summary.totalAssignments}</strong>
          <small>Total tour-to-category assignments across the catalog.</small>
        </article>
        <article className="metric-tile">
          <span>Empty categories</span>
          <strong>{workspace.summary.empty}</strong>
          <small>Categories without any assigned tours.</small>
        </article>
        <article className="metric-tile">
          <span>Uncategorized tours</span>
          <strong>{workspace.summary.uncategorizedTours}</strong>
          <small>Tours that still need taxonomy mapping.</small>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Taxonomy list</span>
              <h2>Active categories</h2>
            </div>
          </div>

          <div className="stack-list">
            {workspace.categories.map((category) => (
              <div key={category.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{category.name}</strong>
                  <span>
                    {category.slug}
                    {category.description ? ` · ${category.description}` : ''}
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={(category._count?.tours ?? 0) > 0 ? 'ready' : 'watch'}>
                    {category._count?.tours ?? 0} tours
                  </StatusBadge>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Next actions</span>
              <h2>Catalog cleanup focus</h2>
            </div>
          </div>

          <ul className="support-list">
            <li>Map uncategorized tours to keep discovery filters reliable.</li>
            <li>Merge or remove empty categories that are no longer strategic.</li>
            <li>Align category naming with homepage and collection copy.</li>
          </ul>

          <div className="inspector-actions">
            <Link href="/catalog/tours" className="control-primary-link">
              Open tour catalog
            </Link>
            <Link href="/governance/audit" className="control-secondary-link">
              Open audit
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
