import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  FilterChipGroup,
  MetricBlock,
  SeverityBadge,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import {
  auditFeed,
  listSuperAdminAuditFeed,
  listSuperAdminReleaseQueue,
  listSuperAdminTours,
  releaseQueue,
} from '@/lib/super-admin-data';

export default async function OverviewPage() {
  let tours = [] as Awaited<ReturnType<typeof listSuperAdminTours>>;
  let recentAudit = auditFeed;
  let releaseItems = releaseQueue;

  try {
    [tours, recentAudit, releaseItems] = await Promise.all([
      listSuperAdminTours(),
      listSuperAdminAuditFeed().catch(() => auditFeed),
      listSuperAdminReleaseQueue().catch(() => releaseQueue),
    ]);
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return (
        <div className="workspace-page">
          <ControlPageHeader
            eyebrow="Overview"
            title="Operations center"
            description="Control-plane shell is online, but live gateway data is currently unavailable."
          />
          <ErrorState
            title="Gateway unavailable"
            description={error.message}
            actions={
              <Link href="/catalog/tours" className="control-secondary-link">
                Open catalog shell
              </Link>
            }
          />
        </div>
      );
    }

    throw error;
  }

  const validatedCount = tours.filter((tour) => tour.lifecycle === 'validated').length;
  const blockedCount = tours.filter((tour) => tour.lifecycle === 'qa-blocked').length;
  const publishedCount = tours.filter((tour) => tour.lifecycle === 'published').length;
  const avgReadiness = tours.length
    ? Math.round(tours.reduce((acc, tour) => acc + tour.readinessScore, 0) / tours.length)
    : 0;

  const releaseNeedsAttention = releaseItems.filter((item) => item.state === 'review').length;
  const qaBlockedTours = tours
    .filter((tour) => tour.lifecycle === 'qa-blocked')
    .sort((left, right) => right.readinessScore - left.readinessScore)
    .slice(0, 4);

  const recentCatalogMovement = [...tours]
    .sort((left, right) => right.updatedLabel.localeCompare(left.updatedLabel))
    .slice(0, 8);

  return (
    <div className="workspace-page cp-ops-page">
      <ControlPageHeader
        eyebrow="Overview"
        title="Operations center"
        description="Track release posture, unblock catalog issues, and move inventory from draft to publish safely."
        meta={`${tours.length.toLocaleString()} tours in managed catalog`}
        actions={
          <>
            <Link href="/governance/releases" className="control-secondary-link">
              Releases queue
            </Link>
            <Link href="/catalog/tours/new" className="control-primary-link">
              New tour
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Published"
          value={publishedCount}
          support="Live and mapped"
          tone="success"
        />
        <MetricBlock
          label="Validated"
          value={validatedCount}
          support="Ready for release decision"
          tone="info"
        />
        <MetricBlock
          label="QA blocked"
          value={blockedCount}
          support="Requires operator action"
          tone={blockedCount > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Avg readiness"
          value={`${avgReadiness}%`}
          support="Across active tours"
        />
      </section>

      <section
        className="workspace-panel cp-blocker-rail"
        aria-label="Blockers and release attention"
      >
        <ControlSectionHeader
          title="Blockers and release attention"
          description="Surface hard blockers first, then warnings requiring release review."
          actions={
            <Link href="/governance/releases" className="panel-link">
              Open governance rail
            </Link>
          }
        />

        <div className="cp-blocker-grid">
          <article>
            <h3>Release queue attention</h3>
            <p>
              {releaseNeedsAttention} packages need structured review before scheduling or publish.
            </p>
          </article>

          <article>
            <h3>QA blockers</h3>
            <p>{blockedCount} tours are currently blocked by quality or operational checks.</p>
          </article>

          <article>
            <h3>Operational intent</h3>
            <p>
              Resolve blockers first, then advance validated records into governed release windows.
            </p>
          </article>
        </div>
      </section>

      <section className="workspace-grid cp-workflow-grid">
        <article className="workspace-panel">
          <ControlSectionHeader
            title="Workflow health"
            description="Pipeline distribution by lifecycle stage"
          />
          <div className="cp-health-stack">
            <div>
              <span>Draft</span>
              <strong>{tours.filter((tour) => tour.lifecycle === 'draft').length}</strong>
            </div>
            <div>
              <span>Validated</span>
              <strong>{validatedCount}</strong>
            </div>
            <div>
              <span>Published</span>
              <strong>{publishedCount}</strong>
            </div>
            <div>
              <span>Blocked</span>
              <strong>{blockedCount}</strong>
            </div>
          </div>
        </article>

        <article className="workspace-panel">
          <ControlSectionHeader
            title="Catalog blockers"
            description="Highest-priority records requiring fixes"
            actions={
              <Link href="/catalog/tours?status=qa-blocked" className="panel-link">
                Open blocked tours
              </Link>
            }
          />

          {qaBlockedTours.length === 0 ? (
            <EmptyState
              title="No blockers"
              description="All monitored tours are currently clear."
            />
          ) : (
            <ul className="cp-compact-list">
              {qaBlockedTours.map((tour) => (
                <li key={tour.id}>
                  <div>
                    <strong>{tour.title}</strong>
                    <span>
                      {tour.city} | readiness {tour.readinessScore}%
                    </span>
                  </div>
                  <Link href={`/catalog/tours/${tour.id}`} className="control-secondary-link">
                    Fix
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="workspace-panel">
          <ControlSectionHeader
            title="Recent audit pulse"
            description="Latest governance-relevant system activity"
            actions={
              <Link href="/governance/audit" className="panel-link">
                Full audit
              </Link>
            }
          />

          <ul className="cp-compact-list">
            {recentAudit.slice(0, 6).map((item) => (
              <li key={item.id}>
                <div>
                  <strong>
                    {item.actor} {item.action}
                  </strong>
                  <span>
                    {item.target} | {item.timestamp}
                  </span>
                </div>
                <SeverityBadge severity="info">{item.surface}</SeverityBadge>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Recent catalog movement"
          description="Compact snapshot of most recently touched tours"
          actions={
            <Link href="/catalog/tours" className="panel-link">
              Open tours workspace
            </Link>
          }
        />

        <TableToolbar
          leading={
            <FilterChipGroup label="Views">
              <Link href="/catalog/tours" className="filter-chip" data-active="true">
                All tours
              </Link>
              <Link href="/catalog/tours?status=validated" className="filter-chip">
                Ready to release
              </Link>
              <Link href="/catalog/tours?status=qa-blocked" className="filter-chip">
                Blocked
              </Link>
            </FilterChipGroup>
          }
          trailing={
            <Link href="/catalog/tours/new" className="control-primary-link">
              Create tour
            </Link>
          }
        />

        <div className="cp-movement-table-wrap">
          <table className="cp-movement-table" aria-label="Recent catalog movement">
            <thead>
              <tr>
                <th>Tour</th>
                <th>Lifecycle</th>
                <th>Readiness</th>
                <th>Missing content</th>
                <th>Owner</th>
                <th>Updated</th>
                <th>Next action</th>
              </tr>
            </thead>
            <tbody>
              {recentCatalogMovement.map((tour) => (
                <tr key={tour.id}>
                  <td>
                    <strong>{tour.title}</strong>
                    <span>{tour.city}</span>
                  </td>
                  <td>
                    <SeverityBadge
                      severity={
                        tour.lifecycle === 'qa-blocked'
                          ? 'blocker'
                          : tour.lifecycle === 'draft'
                            ? 'warning'
                            : 'info'
                      }
                    >
                      {tour.lifecycle}
                    </SeverityBadge>
                  </td>
                  <td>{tour.readinessScore}%</td>
                  <td>
                    {tour.missingIndicators.length === 0 ? 'Clear' : tour.missingIndicators[0]}
                  </td>
                  <td>{tour.ownerLabel}</td>
                  <td>{tour.updatedLabel}</td>
                  <td>
                    <Link href={`/catalog/tours/${tour.id}`} className="control-secondary-link">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="workspace-panel cp-quick-actions">
        <ControlSectionHeader
          title="Quick actions"
          description="Common high-value operator actions"
        />
        <div className="cp-quick-actions-grid">
          <Link href="/catalog/tours/new" className="cp-quick-action-card">
            <strong>Create new tour draft</strong>
            <span>Start structured authoring in Tour Studio.</span>
          </Link>
          <Link href="/catalog/options" className="cp-quick-action-card">
            <strong>Review option readiness</strong>
            <span>Enforce default option posture and sellability.</span>
          </Link>
          <Link href="/content-media/library" className="cp-quick-action-card">
            <strong>Fix media parity gaps</strong>
            <span>Resolve missing hero/gallery assets quickly.</span>
          </Link>
          <Link href="/governance/releases" className="cp-quick-action-card">
            <strong>Process release queue</strong>
            <span>Advance pending packages with audit confidence.</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
