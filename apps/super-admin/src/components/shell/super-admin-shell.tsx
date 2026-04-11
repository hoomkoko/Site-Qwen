import Link from 'next/link';

import { logoutAction } from '@/app/login/actions';
import type { SuperAdminSession } from '@/lib/super-admin-auth';

import { StatusBadge } from './status-badge';
import { SuperAdminNav } from './super-admin-nav';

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
          <Link href="/" className="control-brand-mark">
            SeaLand Control
          </Link>
          <p className="control-brand-copy">
            Catalog authority, release governance, and audit-safe publishing for the super-admin
            team.
          </p>
        </div>

        <SuperAdminNav />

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
          <div className="control-toolbar-copy">
            <span className="control-toolbar-label">SeaLand Super Admin Platform</span>
            <strong>Catalog, release, and governance control plane</strong>
          </div>

          <div className="control-toolbar-actions">
            <StatusBadge tone="environment">Shared Staff Auth</StatusBadge>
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
