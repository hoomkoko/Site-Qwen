'use client';

import { Badge } from '@/components/ui/badge';
import { Tab, TabList, Tabs } from '@/components/ui/tabs';
import { SETTINGS_TABS, type SettingsTabId } from './settings-config';

interface SettingsTabNavProps {
  activeTab: SettingsTabId;
  onTabChange: (tab: SettingsTabId) => void;
  featureFlagCount: number;
}

export function SettingsTabNav({ activeTab, onTabChange, featureFlagCount }: SettingsTabNavProps) {
  return (
    <Tabs activeTab={activeTab} onTabChange={(tab) => onTabChange(tab as SettingsTabId)}>
      <TabList className="sa-settings-tab-list">
        {SETTINGS_TABS.map((tab) => (
          <Tab key={tab.id} id={tab.id} controlsId={null}>
            <span className="sa-settings-tab-label">{tab.label}</span>
            {tab.id === 'feature-flags' ? (
              <Badge variant="info" count={featureFlagCount} className="sa-settings-tab-count" />
            ) : null}
          </Tab>
        ))}
      </TabList>
    </Tabs>
  );
}
