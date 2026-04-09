'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type TourEditorSection = {
  key: string;
  label: string;
  content: ReactNode;
};

export interface TourEditorLayoutProps {
  title: string;
  subtitle?: string;
  sections: TourEditorSection[];
  saveStatus: 'saved' | 'saving' | 'unsaved';
  onBack: () => void;
  onSave: () => void;
  onPreview?: () => void;
  hasTourOptions?: boolean;
  tourOptionsHref?: string;
  actions?: ReactNode;
}

export function TourEditorLayout({
  title,
  subtitle,
  sections,
  saveStatus,
  onBack,
  onSave,
  onPreview,
  hasTourOptions,
  tourOptionsHref,
  actions,
}: TourEditorLayoutProps) {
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
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            ← Back
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold">{title}</h1>
            {subtitle ? <p className="text-muted-foreground text-sm">{subtitle}</p> : null}
          </div>
          <span className={cn('text-sm font-medium', saveStatusColor)}>{saveStatusText}</span>
          <div className="flex items-center gap-2">
            {onPreview ? (
              <Button variant="outline" size="sm" onClick={onPreview}>
                Preview
              </Button>
            ) : null}
            {hasTourOptions && tourOptionsHref ? (
              <Button variant="outline" size="sm" asChild>
                <a href={tourOptionsHref}>Tour Options</a>
              </Button>
            ) : null}
            <Button size="sm" onClick={onSave} disabled={saveStatus === 'saving'}>
              {saveStatus === 'saving' ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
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
              <span className="text-base font-semibold">{section.label}</span>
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
