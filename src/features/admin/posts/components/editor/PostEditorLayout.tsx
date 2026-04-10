'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export type PostEditorTabKey = 'editor' | 'seo' | 'media' | 'metadata' | 'preview';

export type PostEditorSection = {
  key: string;
  label: string;
  content: ReactNode;
  badge?: ReactNode;
};

export interface PostEditorLayoutProps {
  title: string;
  subtitle?: string;
  sections: PostEditorSection[];
  headerMeta?: ReactNode;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  postStatus: string;
  onBack: () => void;
  onSave: () => void;
  onPublish: () => void;
  publishDisabled?: boolean;
  onPreview?: () => void;
  activeTab: PostEditorTabKey;
  onTabChange: (tab: PostEditorTabKey) => void;
  tabContent?: Partial<Record<PostEditorTabKey, ReactNode>>;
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
}: PostEditorLayoutProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggleSection = (key: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const saveStatusText =
    saveStatus === 'saved'
      ? 'All changes saved'
      : saveStatus === 'saving'
        ? 'Saving...'
        : 'Unsaved changes';

  const saveStatusColor =
    saveStatus === 'saved'
      ? 'text-green-600'
      : saveStatus === 'saving'
        ? 'text-amber-600'
        : 'text-red-600';

  const activeTabContent = activeTab === 'editor' ? null : tabContent?.[activeTab];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            ← Back
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold">{title || 'Untitled Post'}</h1>
            {subtitle ? <p className="text-muted-foreground text-sm">{subtitle}</p> : null}
          </div>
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
          <span className={cn('text-sm font-medium', saveStatusColor)}>{saveStatusText}</span>
          <div className="flex items-center gap-2">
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
          </div>
        </div>

        {headerMeta ? <div className="flex flex-wrap gap-2">{headerMeta}</div> : null}

        <div className="flex gap-1 border-b">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={cn(
                'border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'text-muted-foreground hover:text-foreground border-transparent'
              )}
              onClick={() => onTabChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'editor' ? (
        <div className="flex flex-col gap-4">
          {sections.map((section) => {
            const isCollapsed = collapsed.has(section.key);
            return (
              <div key={section.key} className="bg-card rounded-lg border shadow-sm">
                <button
                  type="button"
                  className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 px-6 py-4 text-left"
                  onClick={() => toggleSection(section.key)}
                >
                  <span className="flex items-center gap-2 text-base font-semibold">
                    {section.label}
                    {section.badge}
                  </span>
                  {isCollapsed ? (
                    <ChevronRight className="text-muted-foreground size-4" />
                  ) : (
                    <ChevronDown className="text-muted-foreground size-4" />
                  )}
                </button>
                {!isCollapsed ? <div className="border-t px-6 py-6">{section.content}</div> : null}
              </div>
            );
          })}
        </div>
      ) : activeTabContent ? (
        <div className="flex flex-col gap-4">{activeTabContent}</div>
      ) : (
        <div className="bg-card text-muted-foreground rounded-lg border p-8 text-center">
          <p className="font-medium">{TABS.find((tab) => tab.key === activeTab)?.label} tab</p>
          <p className="mt-1 text-sm">No panel has been configured for this tab yet.</p>
        </div>
      )}
    </div>
  );
}
