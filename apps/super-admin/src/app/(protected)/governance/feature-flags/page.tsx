import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getFeatureFlagGovernanceData } from '@/lib/super-admin-control-data';

function formatAllocation(allocation: Record<string, number>) {
  const entries = Object.entries(allocation);
  if (!entries.length) {
    return 'No allocation';
  }

  return entries.map(([key, value]) => `${key} ${value}%`).join(' | ');
}

type FlagState = 'active' | 'scheduled' | 'expired' | 'inactive';

function deriveFlagState(flag: {
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
}): FlagState {
  const now = Date.now();
  const startAt = flag.startDate ? new Date(flag.startDate).getTime() : null;
  const endAt = flag.endDate ? new Date(flag.endDate).getTime() : null;

  if (endAt && !Number.isNaN(endAt) && endAt < now) {
    return 'expired';
  }

  if (!flag.isActive && startAt && !Number.isNaN(startAt) && startAt > now) {
    return 'scheduled';
  }

  if (flag.isActive) {
    return 'active';
  }

  return 'inactive';
}

function stateToSeverity(state: FlagState): 'blocker' | 'warning' | 'info' {
  if (state === 'expired') {
    return 'warning';
  }

  if (state === 'scheduled') {
    return 'info';
  }

  return 'info';
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  return date.toLocaleString('en-GB');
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
        <ControlPageHeader
          eyebrow="Governance / Feature Flags"
          title="Feature flag governance"
          description="Rollout controls and experiment posture are unavailable right now."
        />
        <ErrorState title="Feature flag data unavailable" description={workspace.message} />
      </div>
    );
  }

  const states = workspace.flags.map((flag) => deriveFlagState(flag));
  const scheduledRows = states.filter((state) => state === 'scheduled').length;
  const expiredRows = states.filter((state) => state === 'expired').length;

  return (
    <div className="workspace-page cp-governance-page">
      <ControlPageHeader
        eyebrow="Governance / Feature Flags"
        title="Feature flag governance"
        description="Rollout windows, allocation posture, and performance context are presented as compact governance rows."
        meta={`${workspace.flags.length} flag records in active governance inventory`}
        actions={
          <>
            <Link href="/governance/releases" className="control-secondary-link">
              Open release governance
            </Link>
            <Link href="/governance/audit" className="control-secondary-link">
              Open audit timeline
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total flags"
          value={workspace.counts.total}
          support="Feature and experiment switches"
          tone="info"
        />
        <MetricBlock
          label="Active"
          value={workspace.counts.active}
          support="Flags currently serving traffic"
          tone="success"
        />
        <MetricBlock
          label="Scheduled"
          value={Math.max(workspace.counts.scheduled, scheduledRows)}
          support="Flags waiting for start window"
          tone="warning"
        />
        <MetricBlock
          label="Expired"
          value={Math.max(workspace.counts.expired, expiredRows)}
          support="Flags past governance window"
          tone={expiredRows > 0 ? 'warning' : 'default'}
        />
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Flag inventory"
          description="Each row captures lifecycle window, allocation split, and conversion posture."
        />
        <div className="data-table-wrapper">
          <table className="data-table cp-governance-table">
            <thead>
              <tr>
                <th>Flag</th>
                <th>Allocation</th>
                <th>Lifecycle</th>
                <th>Performance</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {workspace.flags.map((flag) => {
                const state = deriveFlagState(flag);

                return (
                  <tr key={flag.id}>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{flag.name}</strong>
                        <span>{flag.key}</span>
                        {flag.description ? <span>{flag.description}</span> : null}
                      </div>
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{flag.variants.length} variants</strong>
                        <span>{formatAllocation(flag.allocation)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="cp-governance-impact">
                        <SeverityBadge severity={stateToSeverity(state)}>{state}</SeverityBadge>
                        <span className="cp-governance-meta">
                          Start {formatDate(flag.startDate)}
                          {flag.endDate ? ` | End ${formatDate(flag.endDate)}` : ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{flag.conversionRateLabel} conversion</strong>
                        <span>
                          {flag.stats?.totalVisitors ?? 0} visitors |{' '}
                          {flag.stats?.totalConversions ?? 0} conversions
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="cp-governance-meta">{flag.updatedAtLabel}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
