'use client';

import { useMemo, type ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AdminCollapsibleSections,
  AdminEditorShell,
  type AdminCollapsibleSection,
  type AdminEditorSaveStatus,
} from '@/features/admin/shared/components';

export type PostEditorTabKey = 'editor' | 'seo' | 'media' | 'metadata' | 'preview';

export type PostEditorSection = AdminCollapsibleSection;

export interface PostEditorLayoutProps {
  title: string;
  subtitle?: string;
  sections: PostEditorSection[];
  headerMeta?: ReactNode;
  saveStatus: AdminEditorSaveStatus;
  postStatus: string;
  onBack: () => void;
  onSave: () => void;
  onPublish: () => void;
  publishDisabled?: boolean;
  onPreview?: () => void;
  activeTab: PostEditorTabKey;
  onTabChange: (tab: PostEditorTabKey) => void;
  tabContent?: Partial<Record<PostEditorTabKey, ReactNode>>;
  inspector?: ReactNode;
  footer?: ReactNode;
}

const TABS: Array<{ key: PostEditorTabKey; label: string }> = [
  { key: 'editor', label: 'Editor' },
  { key: 'seo', label: 'SEO' },
  { key: 'media', label: 'Media' },
  { key: 'metadata', label: 'Metadata' },
  { key: 'preview', label: 'Preview' },
];

export function PostEditorLayout({
  title,
  subtitle,
  sections,
  headerMeta,
  saveStatus,
  postStatus,
  onBack,
  onSave,
  onPublish,
  publishDisabled,
  onPreview,
  activeTab,
  onTabChange,
  tabContent,
  inspector,
  footer,
}: PostEditorLayoutProps) {
  const activeTabContent = activeTab === 'editor' ? null : tabContent?.[activeTab];
  const navItems = useMemo(
    () =>
      TABS.map((tab) => ({
        id: tab.key,
        label: tab.label,
        active: activeTab === tab.key,
        onSelect: () => onTabChange(tab.key),
      })),
    [activeTab, onTabChange]
  );

  return (
    <AdminEditorShell
      title={title || 'Untitled Post'}
      subtitle={subtitle}
      saveStatus={saveStatus}
      onBack={onBack}
      backLabel="Back"
      statusBadge={
        <Badge
          variant="outline"
          className={
            postStatus === 'published'
              ? 'border-green-300 bg-green-50 text-green-700'
              : 'border-amber-300 bg-amber-50 text-amber-700'
          }
        >
          {postStatus}
        </Badge>
      }
      actions={
        <>
          {onPreview ? (
            <Button variant="outline" size="sm" onClick={onPreview}>
              Preview
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={onSave} disabled={saveStatus === 'saving'}>
            {saveStatus === 'saving' ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button size="sm" onClick={onPublish} disabled={publishDisabled}>
            {postStatus === 'published' ? 'Update' : 'Publish'}
          </Button>
        </>
      }
      headerMeta={headerMeta}
      navItems={navItems}
      navTitle="Post workflow"
      inspector={inspector}
      inspectorTitle="Publishing"
      footer={footer}
    >
      {activeTab === 'editor' ? (
        <AdminCollapsibleSections sections={sections} idPrefix="post-editor-section" />
      ) : activeTabContent ? (
        <div className="flex flex-col gap-4">{activeTabContent}</div>
      ) : (
        <div className="bg-card text-muted-foreground rounded-lg border p-8 text-center">
          <p className="font-medium">{TABS.find((tab) => tab.key === activeTab)?.label} tab</p>
          <p className="mt-1 text-sm">No panel has been configured for this tab yet.</p>
        </div>
      )}
    </AdminEditorShell>
  );
}
