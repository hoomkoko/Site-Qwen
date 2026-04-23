'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import {
  SUPER_ADMIN_NAV_GROUPS,
  getFixedRoleLabel,
  navGroupVisibleForRole,
} from './super-admin-route-inventory';
import { useSuperAdminTelemetry } from '@/components/telemetry/super-admin-telemetry';
import { type SuperAdminUiLanguage, translateShellLabel } from './super-admin-i18n';

interface SuperAdminNavProps {
  role: string;
  locale: SuperAdminUiLanguage;
  collapsed?: boolean;
  onNavigate?: () => void;
}

function isChildActive(pathname: string, href: string) {
  if (href === '/') {
    return pathname === '/';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isGroupActive(pathname: string, hrefs: readonly string[]) {
  return hrefs.some((href) => isChildActive(pathname, href));
}

const OPEN_GROUPS_KEY = 'super-admin-nav-open-groups';

function loadOpenGroups() {
  try {
    const raw = localStorage.getItem(OPEN_GROUPS_KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set<string>(parsed) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

function saveOpenGroups(groups: Set<string>) {
  try {
    localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify([...groups]));
  } catch {
    // ignore persistence errors
  }
}

const DEFAULT_OPEN_GROUPS = new Set<string>(['dashboard', 'tours']);

export function SuperAdminNav({ role, locale, collapsed = false, onNavigate }: SuperAdminNavProps) {
  const pathname = usePathname();
  const { trackAction } = useSuperAdminTelemetry();
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(DEFAULT_OPEN_GROUPS));

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const saved = loadOpenGroups();
      if (saved.size > 0) setOpenGroups(saved);
    }, 0);

    return () => window.clearTimeout(handle);
  }, []);

  // Filter nav groups by the signed-in user's role
  const visibleGroups = useMemo(
    () => SUPER_ADMIN_NAV_GROUPS.filter((group) => navGroupVisibleForRole(group.id, role)),
    [role]
  );

  const activeGroupIds = useMemo(
    () =>
      visibleGroups
        .filter((group) =>
          isGroupActive(
            pathname,
            group.children.map((child) => child.href)
          )
        )
        .map((group) => group.id),
    [pathname, visibleGroups]
  );

  const resolvedOpenGroups = useMemo(() => {
    const next = new Set(openGroups);
    // Always keep the active group open
    activeGroupIds.forEach((id) => next.add(id));
    // Remove open state for groups the user can no longer see (role changed)
    return next;
  }, [activeGroupIds, openGroups]);

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      saveOpenGroups(next);
      trackAction('sidebar_group_toggled', {
        group: groupId,
        expanded: !prev.has(groupId),
      });
      return next;
    });
  };

  if (collapsed) {
    return (
      <nav
        className="control-nav control-nav-collapsed"
        aria-label={translateShellLabel(locale, 'Primary navigation')}
      >
        {visibleGroups.map((group) => {
          const primary = group.children.find((child) => child.primary) ?? group.children[0];
          const active = isGroupActive(
            pathname,
            group.children.map((child) => child.href)
          );

          return (
            <Link
              key={group.id}
              href={primary.href}
              className="control-nav-icon-link"
              data-active={active ? 'true' : 'false'}
              aria-label={translateShellLabel(locale, group.label)}
              title={translateShellLabel(locale, group.label)}
              onClick={() => {
                trackAction('sidebar_navigation', {
                  destination: primary.href,
                  group: group.id,
                });
                onNavigate?.();
              }}
            >
              <span>{group.icon}</span>
            </Link>
          );
        })}

        <div className="nav-role-badge nav-role-badge-collapsed" title={`Signed in as ${role}`}>
          <span className="nav-role-icon" aria-hidden="true">
            SA
          </span>
        </div>
      </nav>
    );
  }

  return (
    <nav className="control-nav" aria-label={translateShellLabel(locale, 'Primary navigation')}>
      {visibleGroups.map((group) => {
        const open = resolvedOpenGroups.has(group.id);
        const groupActive = isGroupActive(
          pathname,
          group.children.map((child) => child.href)
        );

        return (
          <section key={group.id} className="nav-section">
            <button
              type="button"
              className="nav-section-trigger"
              data-active={groupActive ? 'true' : 'false'}
              aria-expanded={open}
              aria-controls={`group-${group.id}`}
              onClick={() => toggleGroup(group.id)}
            >
              <span className="nav-section-icon" aria-hidden="true">
                {group.icon}
              </span>
              <span className="nav-section-label">{translateShellLabel(locale, group.label)}</span>
              <span className="nav-section-chevron" data-open={open ? 'true' : 'false'} />
            </button>

            {open && (
              <div id={`group-${group.id}`} className="nav-section-items" role="list">
                {group.children.map((child) => {
                  const active = isChildActive(pathname, child.href);
                  return (
                    <Link
                      key={child.href}
                      href={child.href}
                      className="control-nav-link nav-item-child"
                      data-active={active ? 'true' : 'false'}
                      aria-current={active ? 'page' : undefined}
                      role="listitem"
                      onClick={() => {
                        trackAction('sidebar_navigation', {
                          destination: child.href,
                          group: group.id,
                        });
                        onNavigate?.();
                      }}
                    >
                      <span className="nav-item-label">
                        {translateShellLabel(locale, child.label)}
                      </span>
                      {child.shortcut && (
                        <span className="nav-item-badge" aria-label={`Shortcut ${child.shortcut}`}>
                          {child.shortcut}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      <div className="nav-role-badge" title={`Signed in as ${role}`}>
        <span className="nav-role-icon" aria-hidden="true">
          {translateShellLabel(locale, 'Role')}
        </span>
        <span className="nav-role-label">{getFixedRoleLabel(role)}</span>
      </div>
    </nav>
  );
}
