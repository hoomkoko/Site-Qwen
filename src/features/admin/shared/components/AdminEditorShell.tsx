'use client';

import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type AdminEditorSaveStatus = 'saved' | 'saving' | 'unsaved';

function getSaveStatusText(saveStatus: AdminEditorSaveStatus) {
  switch (saveStatus) {
    case 'saved':
      return 'All changes saved';
    case 'saving':
      return 'Saving...';
    default:
      return 'Unsaved changes';
  }
}

function getSaveStatusClassName(saveStatus: AdminEditorSaveStatus) {
  switch (saveStatus) {
    case 'saved':
      return 'text-green-600';
    case 'saving':
      return 'text-amber-600';
    default:
      return 'text-red-600';
  }
}

export interface AdminEditorShellProps {
  title: string;
  subtitle?: string;
  saveStatus: AdminEditorSaveStatus;
  onBack: () => void;
  backLabel?: string;
  statusBadge?: ReactNode;
  actions?: ReactNode;
  headerMeta?: ReactNode;
  tabs?: ReactNode;
  belowHeaderContent?: ReactNode;
  children: ReactNode;
}

export function AdminEditorShell({
  title,
  subtitle,
  saveStatus,
  onBack,
  backLabel = 'Back',
  statusBadge,
  actions,
  headerMeta,
  tabs,
  belowHeaderContent,
  children,
}: AdminEditorShellProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            {backLabel}
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold">{title}</h1>
            {subtitle ? <p className="text-muted-foreground text-sm">{subtitle}</p> : null}
          </div>
          {statusBadge}
          <span className={cn('text-sm font-medium', getSaveStatusClassName(saveStatus))}>
            {getSaveStatusText(saveStatus)}
          </span>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>

        {headerMeta ? <div className="flex flex-wrap gap-2">{headerMeta}</div> : null}
        {tabs}
        {belowHeaderContent ? (
          <div className="flex items-center gap-2">{belowHeaderContent}</div>
        ) : null}
      </div>

      {children}
    </div>
  );
}
