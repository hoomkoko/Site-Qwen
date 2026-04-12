import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import {
  auditFeed,
  listSuperAdminAuditFeed,
  listSuperAdminTours,
  releaseQueue,
} from '@/lib/super-admin-data';

export default async function OverviewPage() {
  let tours = [] as Awaited<ReturnType<typeof listSuperAdminTours>>;
  let recentAudit = auditFeed;

  try {
    [tours, recentAudit] = await Promise.all([
      listSuperAdminTours(),
      listSuperAdminAuditFeed().catch(() => auditFeed),
    ]);
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <section className="workspace-header">
            <div>
              <span className="eyebrow">Overview</span>
              <h1>Super-admin posture</h1>
            </div>
            <p className="workspace-copy">
              {error.message} The shell is ready, but the live catalog snapshot will appear only
              after the storefront admin gateway responds.
            </p>
          </section>
        </div>
      );
    }

    throw error;
  }

  const prioritizedTours = [...tours]
    .sort((left, right) => right.readinessScore - left.readinessScore)
    .slice(0, 3);
  const validatedCount = tours.filter((tour) => tour.lifecycle === 'validated').length;
  const blockedCount = tours.filter((tour) => tour.lifecycle === 'qa-blocked').length;

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Super-admin posture</h1>
        </div>
        <p className="workspace-copy">
          Keep attention on release-ready inventory, QA blockers, and the approvals that affect the
          storefront quality bar.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Validated tours</span>
          <strong>{validatedCount}</strong>
          <small>Ready for controlled release windows</small>
        </article>
        <article className="metric-tile">
          <span>QA blockers</span>
          <strong>{blockedCount}</strong>
          <small>Require super-admin intervention before publish</small>
        </article>
        <article className="metric-tile">
          <span>Release queue</span>
          <strong>{releaseQueue.length}</strong>
          <small>Drafts and scheduled packages in motion</small>
        </article>
        <article className="metric-tile">
          <span>Recent audit items</span>
          <strong>{auditFeed.length}</strong>
          <small>Fresh control-surface events across catalog and QA</small>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Release focus</span>
              <h2>Queue that needs a decision</h2>
            </div>
            <Link href="/governance/releases" className="panel-link">
              Open releases
            </Link>
          </div>

          <div className="stack-list">
            {releaseQueue.map((item) => (
              <div key={item.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{item.title}</strong>
                  <span>
                    {item.entity} · {item.owner} · {item.window}
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={item.state}>{item.state}</StatusBadge>
                  <small>{item.note}</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Catalog watchlist</span>
              <h2>Best-positioned tour records</h2>
            </div>
            <Link href="/catalog/tours" className="panel-link">
              Open tour catalog
            </Link>
          </div>

          <div className="stack-list">
            {prioritizedTours.map((tour) => (
              <div key={tour.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{tour.title}</strong>
                  <span>
                    {tour.city} · {tour.optionsCount} options · {tour.updatedLabel}
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={tour.lifecycle}>{tour.lifecycle}</StatusBadge>
                  <small>{tour.nextAction}</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Audit pulse</span>
              <h2>Most recent control-surface activity</h2>
            </div>
            <Link href="/governance/audit" className="panel-link">
              Open audit feed
            </Link>
          </div>

          <div className="stack-list">
            {recentAudit.map((item) => (
              <div key={item.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>
                    {item.actor} {item.action}
                  </strong>
                  <span>
                    {item.target} · {item.surface}
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone="audit">{item.surface}</StatusBadge>
                  <small>{item.timestamp}</small>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
