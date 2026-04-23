'use client';

import Link from 'next/link';

import type { SuperAdminSession } from '@/lib/super-admin-auth';

import { StatusBadge } from './status-badge';
import { SuperAdminNav } from './super-admin-nav';
import type { SuperAdminUiLanguage } from './super-admin-i18n';

interface SidebarCollapseButtonProps {
  collapsed: boolean;
  onClick: () => void;
}

function SidebarCollapseButton({ collapsed, onClick }: SidebarCollapseButtonProps) {
  return (
    <button
      type="button"
      className="sidebar-collapse-btn"
      data-collapsed={collapsed ? 'true' : 'false'}
      onClick={onClick}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M10 3L5 8L10 13"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export interface AppSidebarProps {
  session: SuperAdminSession;
  collapsed: boolean;
  mobileOpen: boolean;
  locale: SuperAdminUiLanguage;
  onToggleCollapsed: () => void;
  onNavigate: () => void;
  tLabel: (label: string) => string;
}

export function AppSidebar({
  session,
  collapsed,
  mobileOpen,
  locale,
  onToggleCollapsed,
  onNavigate,
  tLabel,
}: AppSidebarProps) {
  return (
    <aside
      className="control-sidebar"
      data-collapsed={collapsed ? 'true' : 'false'}
      data-mobile-open={mobileOpen ? 'true' : 'false'}
      aria-label={tLabel('Primary navigation')}
    >
      <div className="control-sidebar-top">
        <div className="control-brand-lockup">
          <Link href="/dashboard" className="control-brand-mark" aria-label="SeaLand home">
            SeaLand
            <span className="control-brand-accent">Ops</span>
          </Link>
          {!collapsed && (
            <p className="control-brand-copy">{tLabel('SeaLand internal operating system')}</p>
          )}
        </div>

        <SuperAdminNav
          role={session.role}
          locale={locale}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      </div>

      <div className="control-sidebar-footer">
        {!collapsed && (
          <div className="control-profile">
            <div>
              <p className="control-profile-name">{session.name}</p>
              <p className="control-profile-email">{session.email}</p>
            </div>
            <StatusBadge tone="role">{session.role.replaceAll('_', ' ')}</StatusBadge>
          </div>
        )}

        <SidebarCollapseButton collapsed={collapsed} onClick={onToggleCollapsed} />
      </div>
    </aside>
  );
}
