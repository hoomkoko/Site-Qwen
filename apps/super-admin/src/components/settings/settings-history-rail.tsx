import Link from 'next/link';

import { Badge } from '@/components/ui/badge';

interface SettingsHistoryEntry {
  id: string;
  actor: string;
  createdAtLabel: string;
  keySummary: string;
}

interface SettingsHistoryRailProps {
  history: SettingsHistoryEntry[];
  envBackedCount: number;
  publicCount: number;
  featureFlagCount: number;
  gatewayOrigin: string;
}

export function SettingsHistoryRail({
  history,
  envBackedCount,
  publicCount,
  featureFlagCount,
  gatewayOrigin,
}: SettingsHistoryRailProps) {
  return (
    <aside className="workspace-panel sa-settings-rail">
      <div className="cp-section-header">
        <div>
          <h2>Operational notes</h2>
          <p>
            Keep true system-wide defaults here and route content work back to its owning module.
          </p>
        </div>
      </div>

      <div className="sa-settings-rail-stack">
        <section className="sa-settings-note-card">
          <strong>Scope guardrails</strong>
          <ul className="sa-settings-note-list">
            <li>Homepage changes belong in Homepage.</li>
            <li>Tour and option workflows belong in Tours.</li>
            <li>Taxonomy, media, and user actions stay in their dedicated modules.</li>
          </ul>
        </section>

        <section className="sa-settings-note-card">
          <strong>Environment posture</strong>
          <div className="sa-settings-stat-row">
            <Badge variant="warning">{envBackedCount}</Badge>
            <span>Env-backed values</span>
          </div>
          <div className="sa-settings-stat-row">
            <Badge variant="accent">{publicCount}</Badge>
            <span>Public storefront defaults</span>
          </div>
          <div className="sa-settings-stat-row">
            <Badge variant="info">{featureFlagCount}</Badge>
            <span>Feature flags currently tracked</span>
          </div>
          <p className="sa-settings-rail-caption">{gatewayOrigin}</p>
        </section>

        <section className="sa-settings-note-card">
          <strong>Recent settings history</strong>
          {history.length > 0 ? (
            <ul className="cp-compact-list sa-settings-history-list">
              {history.map((entry) => (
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
            <p className="sa-settings-rail-caption">No settings writes recorded yet.</p>
          )}
        </section>

        <div className="inspector-actions">
          <Link href="/users-access" className="control-secondary-link">
            Users & Access
          </Link>
          <Link href="/reporting" className="control-secondary-link">
            Reporting
          </Link>
        </div>
      </div>
    </aside>
  );
}
