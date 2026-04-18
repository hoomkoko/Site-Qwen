'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

import { logoutAction } from '@/app/login/actions';
import type { SuperAdminSession } from '@/lib/super-admin-auth';

import { useSuperAdminTelemetry } from '@/components/telemetry/super-admin-telemetry';
import { Tooltip } from '@/components/ui';
import { buildSuperAdminBreadcrumbs } from './super-admin-route-inventory';
import { StatusBadge } from './status-badge';
import { SuperAdminCommandMenu } from './super-admin-command-menu';
import { translateShellLabel } from './super-admin-i18n';

interface Notification {
  id: string;
  title: string;
  time: string;
  href: string;
  unread: boolean;
  severity: 'blocker' | 'warning' | 'info';
}

const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: 'bk-1',
    title: '2 bookings require attention — incomplete state',
    time: '5m ago',
    href: '/bookings',
    unread: true,
    severity: 'blocker',
  },
  {
    id: 'rv-1',
    title: '3 customer reviews pending approval',
    time: '28m ago',
    href: '/reviews',
    unread: true,
    severity: 'warning',
  },
  {
    id: 'med-1',
    title: 'Media health: 5 broken images detected',
    time: '2h ago',
    href: '/media',
    unread: false,
    severity: 'info',
  },
];

function Breadcrumb({ pathname, locale }: { pathname: string; locale: 'en' | 'tr' }) {
  const t = (label: string) => translateShellLabel(locale, label);
  const crumbs = buildSuperAdminBreadcrumbs(pathname).map((crumb) => ({
    ...crumb,
    label: t(crumb.label),
  }));

  return (
    <nav className="toolbar-breadcrumb" aria-label="Breadcrumb">
      <ol>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={crumb.href}>
              {!last ? (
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

function NotificationBell({
  notifications,
  onMarkAllRead,
  onItemRead,
}: {
  notifications: Notification[];
  onMarkAllRead: () => void;
  onItemRead: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  return (
    <div ref={containerRef} className="notification-shell">
      <button
        type="button"
        className="notification-bell"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M10 2a6 6 0 0 0-6 6v2.5L2.5 12v1h15v-1L16 10.5V8a6 6 0 0 0-6-6zm0 16a2 2 0 0 0 2-2H8a2 2 0 0 0 2 2z"
            fill="currentColor"
          />
        </svg>
        {unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-dropdown" role="dialog" aria-label="Notifications">
          <div className="notification-dropdown-header">
            <strong>Activity</strong>
            <button type="button" className="notification-action-link" onClick={onMarkAllRead}>
              Mark all read
            </button>
          </div>

          {notifications.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="notification-item"
              data-unread={item.unread ? 'true' : 'false'}
              onClick={() => {
                onItemRead(item.id);
                setOpen(false);
              }}
            >
              <span className="notification-dot" data-severity={item.severity} aria-hidden="true" />
              <span className="notification-item-body">
                <span className="notification-item-title">{item.title}</span>
                <span className="notification-item-time">{item.time}</span>
              </span>
            </Link>
          ))}

          <div className="notification-footer-link-row">
            <Link
              href="/bookings"
              className="notification-footer-link"
              onClick={() => setOpen(false)}
            >
              Open bookings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function UserMenu({ session }: { session: SuperAdminSession }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const initials = useMemo(
    () =>
      session.name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    [session.name]
  );

  return (
    <div ref={containerRef} className="toolbar-user-menu">
      <button
        type="button"
        className="toolbar-user-btn"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-label={`User menu for ${session.name}`}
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
          <div className="user-menu-divider" />
          <Link
            href="/settings"
            className="control-secondary-link user-menu-link"
            onClick={() => setOpen(false)}
          >
            Platform settings
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="control-ghost-button user-menu-signout">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export interface AppHeaderProps {
  session: SuperAdminSession;
  pathname: string;
  locale: 'en' | 'tr';
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onLanguageChange: (lang: 'en' | 'tr') => void;
  onOpenShortcuts: () => void;
  tLabel: (label: string) => string;
}

export function AppHeader({
  session,
  pathname,
  locale,
  mobileOpen,
  onToggleMobile,
  onLanguageChange,
  onOpenShortcuts,
  tLabel,
}: AppHeaderProps) {
  const { trackAction } = useSuperAdminTelemetry();
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const environmentLabel = process.env.NEXT_PUBLIC_SUPER_ADMIN_ENV || 'Production';

  return (
    <header className="control-toolbar" role="banner">
      <div className="toolbar-left">
        <button
          type="button"
          className="toolbar-nav-toggle"
          onClick={onToggleMobile}
          aria-label={tLabel('Toggle navigation')}
          aria-expanded={mobileOpen}
        >
          <span aria-hidden="true" />
        </button>
        <Breadcrumb pathname={pathname} locale={locale} />
      </div>

      <div className="toolbar-center cp-toolbar-priority-cmd">
        <SuperAdminCommandMenu />
      </div>

      <div className="toolbar-right">
        <StatusBadge tone="environment">{environmentLabel}</StatusBadge>
        <Tooltip content="Keyboard shortcuts (?)">
          <button
            type="button"
            className="control-ghost-button toolbar-shortcuts-help"
            onClick={onOpenShortcuts}
            aria-label="Open keyboard shortcuts help"
          >
            ?
          </button>
        </Tooltip>
        <div className="toolbar-lang-switch" role="group" aria-label={tLabel('Interface language')}>
          <button
            type="button"
            className="control-ghost-button"
            data-active={locale === 'en' ? 'true' : 'false'}
            onClick={() => {
              trackAction('language_switched', { language: 'en' });
              onLanguageChange('en');
            }}
          >
            EN
          </button>
          <button
            type="button"
            className="control-ghost-button"
            data-active={locale === 'tr' ? 'true' : 'false'}
            onClick={() => {
              trackAction('language_switched', { language: 'tr' });
              onLanguageChange('tr');
            }}
          >
            TR
          </button>
        </div>

        <NotificationBell
          notifications={notifications}
          onMarkAllRead={() => {
            trackAction('notifications_mark_all_read');
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
          }}
          onItemRead={(id) => {
            trackAction('notification_opened', { notificationId: id });
            setNotifications((prev) =>
              prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
            );
          }}
        />

        <UserMenu session={session} />
      </div>
    </header>
  );
}
