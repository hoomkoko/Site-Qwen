'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { logoutAction } from '@/app/login/actions';
import type { SuperAdminSession } from '@/lib/super-admin-auth';

import { StatusBadge } from './status-badge';
import { SuperAdminCommandMenu } from './super-admin-command-menu';
import { SuperAdminNav } from './super-admin-nav';

// ─── Breadcrumb ───────────────────────────────────────────────────────────────

const BREADCRUMB_LABELS: Record<string, string> = {
  '': 'Overview',
  bookings: 'Bookings',
  customers: 'Customers',
  catalog: 'Catalog',
  tours: 'Tours',
  categories: 'Categories',
  pricing: 'Pricing',
  availability: 'Availability',
  marketing: 'Marketing',
  homepage: 'Homepage',
  collections: 'Collections',
  media: 'Media',
  reviews: 'Reviews',
  releases: 'Releases',
  flags: 'Feature Flags',
  roles: 'Roles',
  audit: 'Audit',
  settings: 'Settings',
  new: 'New',
  edit: 'Edit',
};

function Breadcrumb({ pathname }: { pathname: string }) {
  const segments = pathname.split('/').filter(Boolean);

  const crumbs = [
    { label: 'SeaLand', href: '/' },
    ...segments.map((seg, i) => ({
      label: BREADCRUMB_LABELS[seg] ?? seg,
      href: '/' + segments.slice(0, i + 1).join('/'),
    })),
  ];

  return (
    <nav className="toolbar-breadcrumb" aria-label="Breadcrumb">
      <ol>
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <li key={crumb.href}>
              {!isLast ? (
                <>
                  <Link href={crumb.href}>{crumb.label}</Link>
                  <span className="toolbar-breadcrumb-sep" aria-hidden="true">
                    /
                  </span>
                </>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ─── Notification Bell ────────────────────────────────────────────────────────

interface Notification {
  id: string;
  title: string;
  time: string;
  unread: boolean;
}

const MOCK_NOTIFICATIONS: Notification[] = [
  { id: '1', title: 'Release v3.14 pending approval', time: '5m ago', unread: true },
  { id: '2', title: '2 tours flagged for QA review', time: '42m ago', unread: true },
  { id: '3', title: 'Pricing rule updated by admin', time: '2h ago', unread: false },
];

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unreadCount = MOCK_NOTIFICATIONS.filter((n) => n.unread).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        className="notification-bell"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M10 2a6 6 0 0 0-6 6v2.5L2.5 12v1h15v-1L16 10.5V8a6 6 0 0 0-6-6zm0 16a2 2 0 0 0 2-2H8a2 2 0 0 0 2 2z"
            fill="currentColor"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="notification-count" aria-hidden="true">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="notification-dropdown" role="dialog" aria-label="Notifications">
          <div className="notification-dropdown-header">
            <strong>Notifications</strong>
            <button
              type="button"
              style={{
                background: 'none',
                border: 'none',
                fontSize: '0.8rem',
                color: 'var(--accent)',
                cursor: 'pointer',
                fontWeight: 600,
              }}
              onClick={() => setOpen(false)}
            >
              Mark all read
            </button>
          </div>
          {MOCK_NOTIFICATIONS.map((n) => (
            <div key={n.id} className="notification-item" data-unread={n.unread ? 'true' : 'false'}>
              {n.unread && <div className="notification-dot" />}
              <div className="notification-item-body">
                <div className="notification-item-title">{n.title}</div>
                <div className="notification-item-time">{n.time}</div>
              </div>
            </div>
          ))}
          <div style={{ padding: '10px 16px', textAlign: 'center' }}>
            <Link
              href="/releases"
              style={{ fontSize: '0.82rem', color: 'var(--accent)', fontWeight: 600 }}
              onClick={() => setOpen(false)}
            >
              View all in Releases →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── User Menu ────────────────────────────────────────────────────────────────

function UserMenu({ session }: { session: SuperAdminSession }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = session.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        className="toolbar-user-btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`User menu for ${session.name}`}
        aria-haspopup="true"
      >
        <span className="toolbar-avatar" aria-hidden="true">
          {initials}
        </span>
        <span className="toolbar-user-chevron" aria-hidden="true">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path
              d="M1.5 3.5L5 7L8.5 3.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      {open && (
        <div className="toolbar-user-menu-popover" role="menu" aria-label="User menu">
          <strong>{session.name}</strong>
          <span>{session.email}</span>
          <StatusBadge tone="role">{session.role.replaceAll('_', ' ')}</StatusBadge>
          <div style={{ height: '1px', background: 'var(--line)', margin: '4px 0' }} />
          <Link
            href="/settings"
            className="control-secondary-link"
            style={{ fontSize: '0.84rem' }}
            onClick={() => setOpen(false)}
          >
            Platform settings
          </Link>
          <form action={logoutAction} style={{ marginTop: 4 }}>
            <button
              type="submit"
              className="control-ghost-button"
              style={{ fontSize: '0.84rem', width: '100%' }}
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// ─── Sidebar Collapse Toggle ──────────────────────────────────────────────────

function SidebarCollapseBtn({ collapsed, onClick }: { collapsed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="sidebar-collapse-btn"
      onClick={onClick}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        style={{
          transform: collapsed ? 'rotate(180deg)' : 'none',
          transition: 'transform 220ms',
        }}
      >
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

// ─── Shell ────────────────────────────────────────────────────────────────────

const SIDEBAR_COLLAPSED_KEY = 'sidebar-collapsed';

export function SuperAdminShell({
  session,
  children,
}: {
  session: SuperAdminSession;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // G+letter keyboard navigation
  const gPressed = useRef(false);
  const gTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Restore collapsed state
    try {
      const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (stored === 'true') setSidebarCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // G+key navigation
  useEffect(() => {
    const GOTO_MAP: Record<string, string> = {
      o: '/',
      b: '/bookings',
      c: '/customers',
      t: '/catalog/tours',
      r: '/releases',
      f: '/flags',
      s: '/settings',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (typing) return;

      if (e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey) {
        gPressed.current = true;
        if (gTimeout.current) clearTimeout(gTimeout.current);
        gTimeout.current = setTimeout(() => {
          gPressed.current = false;
        }, 1000);
        return;
      }

      if (gPressed.current && GOTO_MAP[e.key.toLowerCase()]) {
        e.preventDefault();
        gPressed.current = false;
        if (gTimeout.current) clearTimeout(gTimeout.current);
        window.location.href = GOTO_MAP[e.key.toLowerCase()];
      }

      // [ / ] bracket keys to collapse/expand sidebar
      if (e.key === '[' && !typing) {
        toggleSidebar();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (gTimeout.current) clearTimeout(gTimeout.current);
    };
  }, [toggleSidebar]);

  return (
    <>
      {/* Skip-to-content for keyboard/screen-reader users */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <div
        className="control-app-shell"
        data-sidebar-collapsed={sidebarCollapsed ? 'true' : 'false'}
      >
        <aside className="control-sidebar" aria-label="Site navigation">
          {/* Brand */}
          <div className="control-brand-lockup">
            <Link href="/" className="control-brand-mark" aria-label="SeaLand Control — Home">
              SeaLand
              <span style={{ color: 'var(--accent)', fontWeight: 800 }}> ✦</span>
            </Link>
            {!sidebarCollapsed && <p className="control-brand-copy">Super-admin control plane</p>}
          </div>

          {/* Navigation */}
          {!sidebarCollapsed && <SuperAdminNav role={session.role} />}

          {/* Footer */}
          <div className="control-sidebar-footer">
            {!sidebarCollapsed && (
              <div className="control-profile">
                <div>
                  <p className="control-profile-name">{session.name}</p>
                  <p className="control-profile-email">{session.email}</p>
                </div>
              </div>
            )}

            {/* Sidebar jump bar */}
            <div className="sidebar-jump-bar">
              <Link href="/bookings" className="sidebar-jump-link" title="Bookings (G B)">
                B
              </Link>
              <Link href="/catalog/tours" className="sidebar-jump-link" title="Tours (G T)">
                T
              </Link>
              <Link href="/releases" className="sidebar-jump-link" title="Releases (G R)">
                R
              </Link>
            </div>

            <SidebarCollapseBtn collapsed={sidebarCollapsed} onClick={toggleSidebar} />
          </div>
        </aside>

        <div className="control-main">
          <header className="control-toolbar" role="banner">
            {/* Left zone: breadcrumb */}
            <Breadcrumb pathname={pathname} />

            {/* Center zone: command menu / search */}
            <SuperAdminCommandMenu />

            {/* Right zone: notifications + user */}
            <div className="toolbar-right">
              <NotificationBell />
              <UserMenu session={session} />
            </div>
          </header>

          <main id="main-content" className="control-main-scroll" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
