'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { logoutAction } from '@/app/login/actions';
import type { SuperAdminSession } from '@/lib/super-admin-auth';

import { ToastProvider } from '@/components/workspace/toast-notification';

import { SUPER_ADMIN_GOTO_SHORTCUTS } from './super-admin-route-inventory';
import { StatusBadge } from './status-badge';
import { SuperAdminCommandMenu } from './super-admin-command-menu';
import { translateShellLabel, useSuperAdminUiLanguage } from './super-admin-i18n';
import { SuperAdminNav } from './super-admin-nav';

const BREADCRUMB_LABELS: Readonly<Record<string, string>> = {
  '': 'Dashboard',
  dashboard: 'Dashboard',
  bookings: 'Bookings',
  homepage: 'Homepage',
  media: 'Media',
  taxonomy: 'Taxonomy',
  'users-access': 'Users & Roles',
  catalog: 'Catalog',
  tours: 'Tours',
  options: 'Options',
  categories: 'Categories',
  destinations: 'Destinations',
  'content-media': 'Media',
  library: 'Media Library',
  reviews: 'Reviews',
  merchandising: 'Homepage',
  governance: 'Users & Access',
  audit: 'Audit Log',
  roles: 'Users & Access',
  'feature-flags': 'Feature Flags',
  reporting: 'Reporting',
  settings: 'Settings',
  new: 'New',
  preview: 'Preview',
};

const SIDEBAR_COLLAPSED_KEY = 'super-admin-sidebar-collapsed';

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
  const segments = pathname.split('/').filter(Boolean);
  const t = (label: string) => translateShellLabel(locale, label);

  const crumbs = [
    { label: 'SeaLand', href: '/dashboard' },
    ...segments.map((segment, index) => ({
      label: t(BREADCRUMB_LABELS[segment] ?? segment),
      href: '/' + segments.slice(0, index + 1).join('/'),
    })),
  ];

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

  const unreadCount = notifications.filter((item) => item.unread).length;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <div ref={containerRef} className="notification-shell">
      <button
        type="button"
        className="notification-bell"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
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
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const initials = useMemo(
    () =>
      session.name
        .split(' ')
        .map((part) => part[0])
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
        onClick={() => setOpen((prev) => !prev)}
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

function SidebarCollapseButton({
  collapsed,
  onClick,
}: {
  collapsed: boolean;
  onClick: () => void;
}) {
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

export function SuperAdminShell({
  session,
  children,
}: {
  session: SuperAdminSession;
  children: React.ReactNode;
}) {
  const { language, setLanguage } = useSuperAdminUiLanguage();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Hydrate sidebar state from localStorage after mount to avoid React #418
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (saved === 'true') {
        setSidebarCollapsed(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);

  const gPressed = useRef(false);
  const gTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (typing) return;

      if (event.key.toLowerCase() === 'g' && !event.ctrlKey && !event.metaKey) {
        gPressed.current = true;

        if (gTimeout.current) {
          clearTimeout(gTimeout.current);
        }

        gTimeout.current = setTimeout(() => {
          gPressed.current = false;
        }, 1100);

        return;
      }

      const destination = SUPER_ADMIN_GOTO_SHORTCUTS[event.key.toLowerCase()];
      if (gPressed.current && destination) {
        event.preventDefault();
        gPressed.current = false;
        if (gTimeout.current) {
          clearTimeout(gTimeout.current);
        }
        window.location.href = destination;
      }

      if (event.key === '[') {
        toggleSidebarCollapsed();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (gTimeout.current) {
        clearTimeout(gTimeout.current);
      }
    };
  }, [toggleSidebarCollapsed]);

  const environmentLabel = process.env.NEXT_PUBLIC_SUPER_ADMIN_ENV || 'Production';
  const t = (label: string) => translateShellLabel(language, label);

  return (
    <>
      <a href="#main-content" className="skip-to-content">
        {t('Skip to main content')}
      </a>

      <div
        className="control-app-shell"
        data-sidebar-collapsed={sidebarCollapsed ? 'true' : 'false'}
        data-sidebar-mobile-open={mobileSidebarOpen ? 'true' : 'false'}
      >
        <button
          type="button"
          className="control-sidebar-backdrop"
          aria-label={t('Close navigation')}
          onClick={() => setMobileSidebarOpen(false)}
        />

        <aside
          className="control-sidebar"
          data-collapsed={sidebarCollapsed ? 'true' : 'false'}
          data-mobile-open={mobileSidebarOpen ? 'true' : 'false'}
          aria-label={t('Primary navigation')}
        >
          <div className="control-sidebar-top">
            <div className="control-brand-lockup">
              <Link href="/dashboard" className="control-brand-mark" aria-label="SeaLand home">
                SeaLand
                <span className="control-brand-accent">Ops</span>
              </Link>
              {!sidebarCollapsed && (
                <p className="control-brand-copy">{t('SeaLand internal operating system')}</p>
              )}
            </div>

            <SuperAdminNav
              role={session.role}
              locale={language}
              collapsed={sidebarCollapsed}
              onNavigate={() => setMobileSidebarOpen(false)}
            />
          </div>

          <div className="control-sidebar-footer">
            {!sidebarCollapsed && (
              <div className="control-profile">
                <div>
                  <p className="control-profile-name">{session.name}</p>
                  <p className="control-profile-email">{session.email}</p>
                </div>
              </div>
            )}

            <SidebarCollapseButton collapsed={sidebarCollapsed} onClick={toggleSidebarCollapsed} />
          </div>
        </aside>

        <div className="control-main">
          <header className="control-toolbar" role="banner">
            <div className="toolbar-left">
              <button
                type="button"
                className="toolbar-nav-toggle"
                onClick={() => setMobileSidebarOpen((prev) => !prev)}
                aria-label={t('Toggle navigation')}
                aria-expanded={mobileSidebarOpen}
              >
                <span aria-hidden="true" />
              </button>
              <Breadcrumb pathname={pathname} locale={language} />
            </div>

            <div className="toolbar-center cp-toolbar-priority-cmd">
              <SuperAdminCommandMenu />
            </div>

            <div className="toolbar-right">
              <StatusBadge tone="environment">{environmentLabel}</StatusBadge>
              <div
                className="toolbar-lang-switch"
                role="group"
                aria-label={t('Interface language')}
              >
                <button
                  type="button"
                  className="control-ghost-button"
                  data-active={language === 'en' ? 'true' : 'false'}
                  onClick={() => setLanguage('en')}
                >
                  EN
                </button>
                <button
                  type="button"
                  className="control-ghost-button"
                  data-active={language === 'tr' ? 'true' : 'false'}
                  onClick={() => setLanguage('tr')}
                >
                  TR
                </button>
              </div>

              <NotificationBell
                notifications={notifications}
                onMarkAllRead={() => {
                  setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
                }}
                onItemRead={(id) => {
                  setNotifications((prev) =>
                    prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
                  );
                }}
              />

              <Link href="/tours/new" className="control-primary-link toolbar-primary-action">
                {t('New Tour')}
              </Link>

              <UserMenu session={session} />
            </div>
          </header>

          <main id="main-content" className="control-main-scroll" tabIndex={-1}>
            <ToastProvider>{children}</ToastProvider>
          </main>
        </div>
      </div>
    </>
  );
}
