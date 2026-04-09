'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type HomepageSection = {
  key: string;
  label: string;
  content: ReactNode;
  badge?: ReactNode;
};

export interface HomepageEditorLayoutProps {
  saveStatus: 'saved' | 'saving' | 'unsaved';
  onSave: () => void;
  onBack: () => void;
  sections: HomepageSection[];
}

export function HomepageEditorLayout({
  saveStatus,
  onSave,
  onBack,
  sections,
}: HomepageEditorLayoutProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggleSection = (key: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const saveStatusText =
    saveStatus === 'saved'
      ? 'All changes saved'
      : saveStatus === 'saving'
        ? 'Saving…'
        : 'Unsaved changes';

  const saveStatusColor =
    saveStatus === 'saved'
      ? 'text-green-600'
      : saveStatus === 'saving'
        ? 'text-amber-600'
        : 'text-red-600';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← Back
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold">Homepage CMS</h1>
          <p className="text-muted-foreground text-sm">
            Control hero, featured content, destinations, and trust signals.
          </p>
        </div>
        <span className={cn('text-sm font-medium', saveStatusColor)}>{saveStatusText}</span>
        <Button size="sm" onClick={onSave} disabled={saveStatus === 'saving'}>
          {saveStatus === 'saving' ? 'Saving…' : 'Save & Publish'}
        </Button>
      </div>

      {/* Sections */}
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
            {!isCollapsed && <div className="border-t px-6 py-6">{section.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
