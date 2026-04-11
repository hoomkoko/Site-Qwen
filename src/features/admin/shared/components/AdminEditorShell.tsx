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
      return 'text-emerald-600';
    case 'saving':
      return 'text-amber-600';
    default:
      return 'text-rose-600';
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
      {/* Row 1: back · title · save indicator · primary actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="-ml-1 shrink-0 text-slate-500 hover:text-slate-700"
        >
          {backLabel}
        </Button>
        <span className="text-slate-300">/</span>
        <h1 className="min-w-0 flex-1 truncate text-lg leading-tight font-semibold text-slate-900">
          {title}
        </h1>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {/* Compact save state dot + label */}
          <span className="flex items-center gap-1.5">
            <span
              className={cn('inline-block size-2 rounded-full', getSaveStatusDot(saveStatus))}
              aria-hidden="true"
            />
            <span className={cn('text-xs font-medium', getSaveStatusClassName(saveStatus))}>
              {getSaveStatusText(saveStatus)}
            </span>
          </span>
          {statusBadge}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>

      {/* Row 2: compact subtitle or meta — only if present */}
      {subtitle || headerMeta || belowHeaderContent ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          {subtitle ? <p className="text-sm leading-snug text-slate-500">{subtitle}</p> : null}
          {headerMeta ? (
            <div className="flex flex-wrap items-center gap-1.5">{headerMeta}</div>
          ) : null}
          {belowHeaderContent ? (
            <div className="flex flex-wrap items-center gap-2">{belowHeaderContent}</div>
          ) : null}
        </div>
      ) : null}

      {/* Row 3: section nav */}
      {tabs ? <div className="mt-3 border-t border-slate-100 pt-3">{tabs}</div> : null}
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
