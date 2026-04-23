'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { SuperAdminSession } from '@/lib/super-admin-auth';

import { AppHeader } from './app-header';
import { AppMain } from './app-main';
import { AppSidebar } from './app-sidebar';
import { SUPER_ADMIN_GOTO_SHORTCUTS } from './super-admin-route-inventory';
import { translateShellLabel, useSuperAdminUiLanguage } from './super-admin-i18n';
import { SuperAdminShortcutsOverlay } from './super-admin-shortcuts-overlay';

const SIDEBAR_COLLAPSED_KEY = 'super-admin-sidebar-collapsed';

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
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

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
    const handle = window.setTimeout(() => {
      try {
        setSidebarCollapsed(localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true');
      } catch {
        // ignore storage errors
      }
    }, 0);

    return () => window.clearTimeout(handle);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (typing) return;

      if (event.key.toLowerCase() === 'g' && !event.ctrlKey && !event.metaKey) {
        gPressed.current = true;
        if (gTimeout.current) clearTimeout(gTimeout.current);
        gTimeout.current = setTimeout(() => {
          gPressed.current = false;
        }, 1100);
        return;
      }

      const destination = SUPER_ADMIN_GOTO_SHORTCUTS[event.key.toLowerCase()];
      if (gPressed.current && destination) {
        event.preventDefault();
        gPressed.current = false;
        if (gTimeout.current) clearTimeout(gTimeout.current);
        window.location.href = destination;
      }

      if (event.key === '?' && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        setShortcutsOpen(true);
      }

      if (event.key === '[') toggleSidebarCollapsed();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (gTimeout.current) clearTimeout(gTimeout.current);
    };
  }, [toggleSidebarCollapsed]);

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

        <AppSidebar
          session={session}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          locale={language}
          onToggleCollapsed={toggleSidebarCollapsed}
          onNavigate={() => setMobileSidebarOpen(false)}
          tLabel={t}
        />

        <div className="control-main">
          <AppHeader
            session={session}
            pathname={pathname}
            locale={language}
            mobileOpen={mobileSidebarOpen}
            onToggleMobile={() => setMobileSidebarOpen((p) => !p)}
            onLanguageChange={setLanguage}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            tLabel={t}
          />
          <AppMain>{children}</AppMain>
        </div>
      </div>
      <SuperAdminShortcutsOverlay open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
}
