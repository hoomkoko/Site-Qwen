import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getFeatureFlagGovernanceData } from '@/lib/super-admin-control-data';

function formatAllocation(allocation: Record<string, number>) {
  const entries = Object.entries(allocation);
  if (!entries.length) {
    return 'No allocation';
  }

  return entries.map(([key, value]) => `${key} ${value}%`).join(' · ');
}

export default async function FeatureFlagsPage() {
  const workspace = await getFeatureFlagGovernanceData().catch((error) => {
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
            <span className="eyebrow">Governance · Feature flags</span>
            <h1>Feature flag governance</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect rollout
            controls and experiment posture.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Governance · Feature flags</span>
          <h1>Feature flag governance</h1>
        </div>
        <p className="workspace-copy">
          Strategic rollout controls are visible in super-admin with live state, allocation splits,
          and conversion posture.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total flags</span>
          <strong>{workspace.counts.total}</strong>
          <small>Feature and experiment flags in the system.</small>
        </article>
        <article className="metric-tile">
          <span>Active</span>
          <strong>{workspace.counts.active}</strong>
          <small>Flags currently live for visitor allocation.</small>
        </article>
        <article className="metric-tile">
          <span>Scheduled</span>
          <strong>{workspace.counts.scheduled}</strong>
          <small>Flags with a start date in the future.</small>
        </article>
        <article className="metric-tile">
          <span>Expired</span>
          <strong>{workspace.counts.expired}</strong>
          <small>Flags past their defined end date.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Flag inventory</span>
            <h2>Rollout posture by key</h2>
          </div>
          <Link href="/governance/releases" className="panel-link">
            Open releases
          </Link>
        </div>

        <div className="stack-list">
          {workspace.flags.map((flag) => (
            <div key={flag.id} className="stack-row">
              <div className="stack-row-copy">
                <strong>{flag.name}</strong>
                <span>
                  {flag.key} · {formatAllocation(flag.allocation)}
                </span>
              </div>
              <div className="stack-row-meta">
                <StatusBadge tone={flag.isActive ? 'ready' : 'watch'}>
                  {flag.isActive ? 'Active' : 'Inactive'}
                </StatusBadge>
                <small>
                  {flag.conversionRateLabel} conversion · updated {flag.updatedAtLabel}
                </small>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
