'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { ControlPageHeader, MetricBlock } from '@/components/workspace/control-plane-primitives';
import { useSuperAdminTelemetry } from '@/components/telemetry/super-admin-telemetry';
import { FeatureFlagsPanel } from './feature-flags-panel';
import { SettingsHistoryRail } from './settings-history-rail';
import { SettingsSectionForm, type SettingRecord } from './settings-section-form';
import { SettingsTabNav } from './settings-tab-nav';
import { getSettingsTab, type ManagedSettingKey, type SettingsTabId } from './settings-config';

interface SettingsWorkspaceData {
  settings: SettingRecord[];
  history: Array<{
    id: string;
    actor: string;
    createdAtLabel: string;
    keySummary: string;
  }>;
  summary: {
    total: number;
    envBacked: number;
    public: number;
  };
}

interface FeatureFlagsData {
  flags: Array<{
    id: string;
    key: string;
    name: string;
    description?: string | null;
    variants: string[];
    allocation: Record<string, number>;
    isActive: boolean;
    startDate?: string | null;
    endDate?: string | null;
    updatedAtLabel: string;
    conversionRateLabel?: string;
    stats?: {
      totalVisitors?: number;
      totalConversions?: number;
    } | null;
  }>;
  counts: {
    total: number;
    active: number;
    scheduled: number;
    expired: number;
  };
}

interface SettingsWorkspaceProps {
  workspace: SettingsWorkspaceData;
  featureFlags: FeatureFlagsData | null;
  gatewayOrigin: string;
  initialTab: SettingsTabId;
}

export function SettingsWorkspace({
  workspace,
  featureFlags,
  gatewayOrigin,
  initialTab,
}: SettingsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { trackAction } = useSuperAdminTelemetry();
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);

  const settingsByKey = useMemo(
    () =>
      Object.fromEntries(workspace.settings.map((setting) => [setting.key, setting])) as Partial<
        Record<ManagedSettingKey, SettingRecord>
      >,
    [workspace.settings]
  );

  const activeTabMeta = getSettingsTab(activeTab);

  function onTabChange(tab: SettingsTabId) {
    setActiveTab(tab);

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set('tab', tab);
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });

    trackAction('settings_tab_viewed', { tab });
  }

  return (
    <div className="workspace-page cp-settings-page sa-settings-page">
      <ControlPageHeader
        eyebrow="Settings"
        title="Workspace settings"
        description="System-wide configuration only. Tours, homepage, media, taxonomy, and governance workflows stay in their own operational modules."
        meta={`${workspace.summary.total} tracked values · ${workspace.summary.envBacked} env-backed · ${workspace.summary.public} public defaults`}
        actions={
          <>
            <Link href="/users-access" className="control-secondary-link">
              Users & Access
            </Link>
            <Link href="/dashboard" className="control-secondary-link">
              Dashboard
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Tracked settings"
          value={workspace.summary.total}
          support="Values currently returned by the shared admin settings API"
          tone="info"
        />
        <MetricBlock
          label="Environment-backed"
          value={workspace.summary.envBacked}
          support="Rendered as read-only because the source of truth is infrastructure"
          tone="warning"
        />
        <MetricBlock
          label="Public defaults"
          value={workspace.summary.public}
          support="Potentially visible on storefront surfaces or metadata fallbacks"
          tone="success"
        />
        <MetricBlock
          label="Feature flags"
          value={featureFlags?.counts.total ?? 0}
          support="Rollout controls currently tracked in the workspace"
          tone="default"
        />
      </section>

      <section className="workspace-panel sa-settings-tab-shell">
        <div className="cp-section-header">
          <div>
            <h2>Shared operational masters</h2>
            <p>
              Manage the global pickup zones, age ranges, season plans, and season presets reused
              across options.
            </p>
          </div>
          <div className="stack-row">
            <Link href="/settings/pickup-zones" className="control-secondary-link">
              Pickup zones
            </Link>
            <Link href="/settings/age-ranges" className="control-secondary-link">
              Age ranges
            </Link>
            <Link href="/settings/season-plans" className="control-secondary-link">
              Season plans
            </Link>
            <Link href="/settings/season-presets" className="control-secondary-link">
              Season presets
            </Link>
          </div>
        </div>
      </section>

      <section className="workspace-panel sa-settings-tab-shell">
        <div className="cp-section-header">
          <div>
            <h2>{activeTabMeta.label}</h2>
            <p>{activeTabMeta.description}</p>
          </div>
          <p className="cp-page-meta">{gatewayOrigin}</p>
        </div>

        <SettingsTabNav
          activeTab={activeTab}
          onTabChange={onTabChange}
          featureFlagCount={featureFlags?.counts.total ?? 0}
        />
      </section>

      <section className="sa-settings-body">
        <div className="sa-settings-main">
          {activeTab === 'feature-flags' ? (
            <FeatureFlagsPanel featureFlags={featureFlags} />
          ) : (
            <SettingsSectionForm tab={activeTab} settingsByKey={settingsByKey} />
          )}
        </div>

        <SettingsHistoryRail
          history={workspace.history}
          envBackedCount={workspace.summary.envBacked}
          publicCount={workspace.summary.public}
          featureFlagCount={featureFlags?.counts.total ?? 0}
          gatewayOrigin={gatewayOrigin}
        />
      </section>
    </div>
  );
}
