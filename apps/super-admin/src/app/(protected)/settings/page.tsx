import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError, getAdminGatewayBaseUrl } from '@/lib/admin-gateway';
import { getSettingsWorkspaceData } from '@/lib/super-admin-control-data';

type SettingRow = Awaited<ReturnType<typeof getSettingsWorkspaceData>>['settings'][number];

type SettingGroupKey = 'platform' | 'publishing' | 'notifications' | 'integrations' | 'compliance';

const SETTING_GROUPS: ReadonlyArray<{
  key: SettingGroupKey;
  title: string;
  description: string;
}> = [
  {
    key: 'platform',
    title: 'Platform',
    description: 'Core runtime, application, and environment behavior.',
  },
  {
    key: 'publishing',
    title: 'Publishing',
    description: 'Storefront publishing, rollout, and approval controls.',
  },
  {
    key: 'notifications',
    title: 'Notifications',
    description: 'Alert channels and operator communication controls.',
  },
  {
    key: 'integrations',
    title: 'Integrations',
    description: 'External service, API, and channel configuration.',
  },
  {
    key: 'compliance',
    title: 'Compliance / Audit',
    description: 'Logging, governance, retention, and security posture settings.',
  },
];

function classifySetting(setting: SettingRow): SettingGroupKey {
  const haystack = `${setting.key} ${setting.label} ${setting.description}`.toLowerCase();

  if (/(audit|compliance|retention|security|privacy|gdpr|policy)/.test(haystack)) {
    return 'compliance';
  }

  if (/(release|publish|rollout|schedule|feature|flag|approve)/.test(haystack)) {
    return 'publishing';
  }

  if (/(notify|notification|email|sms|slack|webhook|alert)/.test(haystack)) {
    return 'notifications';
  }

  if (/(api|gateway|integration|provider|stripe|sentry|analytics|channel|oauth)/.test(haystack)) {
    return 'integrations';
  }

  return 'platform';
}

export default async function SettingsPage() {
  const workspace = await getSettingsWorkspaceData().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Settings"
          title="Platform settings"
          description="Platform configuration data is currently unavailable."
        />
        <ErrorState title="Settings data unavailable" description={workspace.message} />
      </div>
    );
  }

  const grouped = new Map<SettingGroupKey, SettingRow[]>();
  SETTING_GROUPS.forEach((group) => grouped.set(group.key, []));

  workspace.settings.forEach((setting) => {
    const key = classifySetting(setting);
    grouped.get(key)?.push(setting);
  });

  return (
    <div className="workspace-page cp-settings-page">
      <ControlPageHeader
        eyebrow="Settings"
        title="Platform settings"
        description="Settings are grouped into operational configuration domains for safer governance reviews."
        meta={`${workspace.settings.length} settings across ${SETTING_GROUPS.length} domains`}
        actions={
          <>
            <Link href="/governance/audit" className="control-secondary-link">
              Audit timeline
            </Link>
            <Link href="/governance/roles" className="control-secondary-link">
              Roles and access
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total settings"
          value={workspace.summary.total}
          support="Configuration records in this environment"
          tone="info"
        />
        <MetricBlock
          label="Environment-backed"
          value={workspace.summary.envBacked}
          support="Read-only from environment variables"
          tone="warning"
        />
        <MetricBlock
          label="Public"
          value={workspace.summary.public}
          support="Intended for public-facing surfaces"
          tone="default"
        />
        <MetricBlock
          label="Gateway origin"
          value={getAdminGatewayBaseUrl()}
          support="Current admin gateway base URL"
          tone="success"
        />
      </section>

      <section className="workspace-grid cp-settings-grid">
        <div className="cp-settings-main">
          {SETTING_GROUPS.map((group) => {
            const rows = grouped.get(group.key) ?? [];

            return (
              <article key={group.key} className="workspace-panel">
                <ControlSectionHeader title={group.title} description={group.description} />
                {rows.length ? (
                  <div className="data-table-wrapper">
                    <table className="data-table cp-governance-table">
                      <thead>
                        <tr>
                          <th>Setting</th>
                          <th>Source</th>
                          <th>Value</th>
                          <th>Updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((setting) => (
                          <tr key={setting.key}>
                            <td>
                              <div className="cp-governance-row-title">
                                <strong>{setting.label}</strong>
                                <span>{setting.description}</span>
                                <span>{setting.key}</span>
                              </div>
                            </td>
                            <td>
                              <div className="cp-governance-impact">
                                <StatusBadge
                                  tone={setting.source === 'environment' ? 'watch' : 'ready'}
                                >
                                  {setting.source}
                                </StatusBadge>
                                {setting.envVar ? (
                                  <span className="cp-governance-meta">{setting.envVar}</span>
                                ) : null}
                              </div>
                            </td>
                            <td>
                              <span className="cp-governance-note">{setting.value}</span>
                            </td>
                            <td>
                              <span className="cp-governance-meta">{setting.updatedAt}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState
                    title={`No ${group.title.toLowerCase()} settings`}
                    description="No setting records currently map to this domain."
                  />
                )}
              </article>
            );
          })}
        </div>

        <aside className="workspace-panel cp-settings-rail">
          <ControlSectionHeader
            title={`Recent updates (${workspace.history.length})`}
            description="Latest configuration changes with actor and impacted keys."
          />
          {workspace.history.length ? (
            <ul className="cp-compact-list">
              {workspace.history.map((entry) => (
                <li key={entry.id}>
                  <div>
                    <strong>{entry.actor}</strong>
                    <span>{entry.keySummary}</span>
                  </div>
                  <span className="cp-governance-meta">{entry.createdAtLabel}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No recent settings updates"
              description="Configuration history is currently empty."
            />
          )}

          <div className="inspector-actions">
            <Link href="/" className="control-secondary-link">
              Dashboard
            </Link>
            <Link href="/governance/audit" className="control-secondary-link">
              Full audit
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
