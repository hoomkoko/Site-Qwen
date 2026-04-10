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
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 flex-1 space-y-4">
            <Button variant="ghost" size="sm" onClick={onBack} className="w-fit">
              {backLabel}
            </Button>
            <div className="space-y-2">
              <h1 className="admin-page-title">{title}</h1>
              {subtitle ? <p className="admin-page-description">{subtitle}</p> : null}
            </div>
            {headerMeta ? <div className="flex flex-wrap gap-2">{headerMeta}</div> : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {statusBadge}
            <span className={cn('text-sm font-medium', getSaveStatusClassName(saveStatus))}>
              {getSaveStatusText(saveStatus)}
            </span>
            {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
          </div>
        </div>

        {tabs}
        {belowHeaderContent ? (
          <div className="flex flex-wrap items-center gap-2">{belowHeaderContent}</div>
        ) : null}
      </div>
    </div>
  );

  if (navItems.length > 0 || inspector || footer) {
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

  return (
    <section className="flex flex-col gap-6">
      {header}
      <div className={cn('flex flex-col gap-6', contentClassName)}>{children}</div>
    </section>
  );
}
