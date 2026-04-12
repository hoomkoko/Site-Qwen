import { superAdminQuickCreateItems } from '@sealand/admin-sdk';
import Link from 'next/link';

import { logoutAction } from '@/app/login/actions';
import type { SuperAdminSession } from '@/lib/super-admin-auth';
import { releaseQueue } from '@/lib/super-admin-data';

import { StatusBadge } from './status-badge';
import { SuperAdminCommandMenu } from './super-admin-command-menu';
import { SuperAdminNav } from './super-admin-nav';

function getEnvironmentLabel() {
  if (process.env.NODE_ENV === 'production') {
    return 'Production';
  }

  return process.env.SEALAND_ADMIN_GATEWAY_URL ? 'Connected dev' : 'Local dev';
}

export function SuperAdminShell({
  session,
  children,
}: {
  session: SuperAdminSession;
  children: React.ReactNode;
}) {
  return (
    <div className="control-app-shell">
      <aside className="control-sidebar">
        <div className="control-brand-lockup">
          <Link href="/overview" className="control-brand-mark">
            SeaLand Control
          </Link>
          <p className="control-brand-copy">
            Catalog authority, release governance, and audit-safe publishing for the super-admin
            team.
          </p>
        </div>

        <SuperAdminNav role={session.role} />

        <div className="control-sidebar-footer">
          <div className="control-profile">
            <div>
              <p className="control-profile-name">{session.name}</p>
              <p className="control-profile-email">{session.email}</p>
            </div>
            <StatusBadge tone="role">{session.role.replaceAll('_', ' ')}</StatusBadge>
          </div>

          <div className="control-support-strip">
            <span>Surface</span>
            <strong>Protected super-admin workspace</strong>
          </div>

          <form action={logoutAction}>
            <button type="submit" className="control-ghost-button">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="control-main">
        <header className="control-toolbar">
          <div className="control-toolbar-stack">
            <div className="control-toolbar-copy">
              <span className="control-toolbar-label">SeaLand Super Admin Platform</span>
              <strong>Catalog, release, and governance control plane</strong>
            </div>

            <form action="/catalog/tours" className="toolbar-search-form">
              <input
                type="search"
                name="query"
                placeholder="Search tours, options, categories, or locations"
              />
              <button type="submit">Search</button>
            </form>
          </div>

          <div className="control-toolbar-actions">
            <SuperAdminCommandMenu />
            <div className="toolbar-quick-create">
              {superAdminQuickCreateItems.slice(0, 2).map((item) => (
                <Link key={item.href} href={item.href} className="control-secondary-link">
                  {item.label}
                </Link>
              ))}
            </div>
            <StatusBadge tone="environment">{getEnvironmentLabel()}</StatusBadge>
            <Link href="/governance/releases" className="control-secondary-link">
              Notifications {releaseQueue.length}
            </Link>
            <details className="toolbar-user-menu">
              <summary className="control-primary-link">{session.name}</summary>
              <div className="toolbar-user-menu-popover">
                <strong>{session.email}</strong>
                <span>{session.role.replaceAll('_', ' ')}</span>
                <Link href="/settings" className="control-secondary-link">
                  Platform settings
                </Link>
                <form action={logoutAction}>
                  <button type="submit" className="control-ghost-button">
                    Sign out
                  </button>
                </form>
              </div>
            </details>
            <Link href="/catalog/tours" className="control-primary-link">
              Open tour catalog
            </Link>
          </div>
        </header>

        <main className="control-main-scroll">{children}</main>
      </div>
    </div>
  );
}
