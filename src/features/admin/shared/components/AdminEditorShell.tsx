'use client';

import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import {
  AdminWorkspaceScaffold,
  type AdminWorkspaceNavItem,
} from '@/features/admin/shared/scaffolds/AdminWorkspaceScaffold';
import { cn } from '@/lib/utils';

export type AdminEditorSaveStatus = 'saved' | 'saving' | 'unsaved';

function getSaveStatusText(saveStatus: AdminEditorSaveStatus) {
  switch (saveStatus) {
    case 'saved':
      return 'All changes saved';
    case 'saving':
      return 'Saving';
    default:
      return 'Unsaved changes';
  }
}

function getSaveStatusClassName(saveStatus: AdminEditorSaveStatus) {
  switch (saveStatus) {
    case 'saved':
      return 'text-emerald-700';
    case 'saving':
      return 'text-amber-700';
    default:
      return 'text-rose-700';
  }
}

function getSaveStatusDot(saveStatus: AdminEditorSaveStatus) {
  switch (saveStatus) {
    case 'saved':
      return 'bg-emerald-500';
    case 'saving':
      return 'bg-amber-500';
    default:
      return 'bg-rose-500';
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
  navItems?: AdminWorkspaceNavItem[];
  navTitle?: string;
  navIntro?: ReactNode;
  inspector?: ReactNode;
  inspectorTitle?: string;
  footer?: ReactNode;
  contentClassName?: string;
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
  navItems = [],
  navTitle,
  navIntro,
  inspector,
  inspectorTitle,
  footer,
  contentClassName,
  children,
}: AdminEditorShellProps) {
  const header = (
    <div className="admin-page-lead">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="-ml-2 h-auto px-2 py-1 text-slate-500 hover:text-slate-700"
            >
              {backLabel}
            </Button>
            <span>/</span>
            <span className="truncate font-medium text-slate-600">{title}</span>
          </div>

          <div className="space-y-2">
            <h1 className="admin-page-title">{title}</h1>
            {subtitle ? <p className="admin-page-description">{subtitle}</p> : null}
          </div>

          {headerMeta || belowHeaderContent ? (
            <div className="admin-inline-meta">
              {headerMeta}
              {belowHeaderContent}
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className={cn('admin-save-state', getSaveStatusClassName(saveStatus))}>
            <span
              className={cn('inline-flex size-2 rounded-full', getSaveStatusDot(saveStatus))}
              aria-hidden="true"
            />
            {getSaveStatusText(saveStatus)}
          </span>
          {statusBadge}
          {actions}
        </div>
      </div>

      {tabs ? <div>{tabs}</div> : null}
    </div>
  );

  return (
    <AdminWorkspaceScaffold
      header={header}
      navItems={navItems}
      navTitle={navTitle}
      navIntro={navIntro}
      inspector={inspector}
      inspectorTitle={inspectorTitle}
      footer={footer}
      canvasClassName={contentClassName}
    >
      {children}
    </AdminWorkspaceScaffold>
  );
}
