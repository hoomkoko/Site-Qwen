'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';

import { cn } from '@/lib/utils';

export interface AdminWorkspaceNavItem {
  id: string;
  label: ReactNode;
  active?: boolean;
  disabled?: boolean;
  href?: string;
  status?: string;
  onSelect?: () => void;
}

export interface AdminWorkspaceScaffoldProps {
  eyebrow?: ReactNode;
  title?: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  header?: ReactNode;
  navItems?: AdminWorkspaceNavItem[];
  navTitle?: string;
  navIntro?: ReactNode;
  inspector?: ReactNode;
  inspectorTitle?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  canvasClassName?: string;
}

function AdminWorkspaceNavLink({
  item,
  isActive,
  onSelect,
}: {
  item: AdminWorkspaceNavItem;
  isActive: boolean;
  onSelect?: () => void;
}) {
  const classes = cn('admin-workspace-nav-link', item.disabled && 'pointer-events-none opacity-50');

  if (item.href) {
    return (
      <Link
        href={item.href}
        className={classes}
        data-active={isActive ? 'true' : undefined}
        aria-current={isActive ? 'page' : undefined}
        onClick={onSelect}
      >
        <span>{item.label}</span>
        {item.status ? <span className="admin-workspace-nav-status">{item.status}</span> : null}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      data-active={isActive ? 'true' : undefined}
      onClick={onSelect ?? item.onSelect}
      disabled={item.disabled}
    >
      <span>{item.label}</span>
      {item.status ? <span className="admin-workspace-nav-status">{item.status}</span> : null}
    </button>
  );
}

export function AdminWorkspaceScaffold({
  eyebrow,
  title,
  description,
  meta,
  actions,
  header,
  navItems = [],
  navTitle = 'Sections',
  navIntro,
  inspector,
  inspectorTitle = 'Inspector',
  footer,
  children,
  className,
  headerClassName,
  contentClassName,
  canvasClassName,
}: AdminWorkspaceScaffoldProps) {
  const [activeHash, setActiveHash] = useState('');

  useEffect(() => {
    const syncHash = () => {
      setActiveHash(window.location.hash || '');
    };

    syncHash();
    window.addEventListener('hashchange', syncHash);

    return () => {
      window.removeEventListener('hashchange', syncHash);
    };
  }, []);

  const renderedHeader =
    (header ?? title) ? (
      header ?? (
        <div className={cn('admin-page-lead', headerClassName)}>
          {eyebrow ? <div className="admin-page-kicker">{eyebrow}</div> : null}
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0 space-y-3">
              <div className="space-y-2">
                <h1 className="admin-page-title">{title}</h1>
                {description ? <p className="admin-page-description">{description}</p> : null}
              </div>
              {meta ? <div className="flex flex-wrap items-center gap-2">{meta}</div> : null}
            </div>
            {actions ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
            ) : null}
          </div>
        </div>
      )
    ) : null;

  return (
    <section className={cn('admin-page-scaffold flex flex-col gap-6', className)}>
      {renderedHeader}

      <div className={cn('admin-page-body flex flex-col gap-6', contentClassName)}>
        <div className="admin-workspace-grid">
          {navItems.length > 0 ? (
            <aside className="admin-workspace-nav">
              <div className="admin-workspace-nav-inner">
                <p className="admin-workspace-panel-label">{navTitle}</p>
                {navIntro ? <div className="text-sm text-slate-500">{navIntro}</div> : null}
                <nav className="flex flex-col gap-2" aria-label={navTitle}>
                  {navItems.map((item) => {
                    const isActive =
                      item.active ?? (item.href?.startsWith('#') ? item.href === activeHash : false);

                    return (
                      <AdminWorkspaceNavLink
                        key={item.id}
                        item={item}
                        isActive={Boolean(isActive)}
                        onSelect={
                          item.href?.startsWith('#')
                            ? () => {
                                setActiveHash(item.href || '');
                                item.onSelect?.();
                              }
                            : item.onSelect
                        }
                      />
                    );
                  })}
                </nav>
              </div>
            </aside>
          ) : null}

          <div className={cn('admin-workspace-canvas', canvasClassName)}>{children}</div>

          {inspector ? (
            <aside className="admin-workspace-inspector">
              <div className="admin-workspace-nav-inner">
                <p className="admin-workspace-panel-label">{inspectorTitle}</p>
                {inspector}
              </div>
            </aside>
          ) : null}
        </div>

        {footer ? <div className="admin-workspace-footer">{footer}</div> : null}
      </div>
    </section>
  );
}
