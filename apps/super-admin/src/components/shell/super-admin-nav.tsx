'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

interface NavChild {
  href: string;
  label: string;
  shortcut?: string;
}

interface NavGroup {
  id: string;
  label: string;
  icon: string;
  children: NavChild[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: '⌂',
    children: [{ href: '/', label: 'Dashboard', shortcut: 'G O' }],
  },
  {
    id: 'operations',
    label: 'Operations',
    icon: '⚡',
    children: [
      { href: '/bookings', label: 'Bookings', shortcut: 'G B' },
      { href: '/customers', label: 'Customers', shortcut: 'G C' },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog',
    icon: '🗺',
    children: [
      { href: '/catalog/tours', label: 'Tours', shortcut: 'G T' },
      { href: '/catalog/categories', label: 'Categories' },
    ],
  },
  {
    id: 'revenue',
    label: 'Revenue',
    icon: '💰',
    children: [
      { href: '/pricing', label: 'Pricing Rules' },
      { href: '/availability', label: 'Availability' },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: '📣',
    children: [
      { href: '/marketing/homepage', label: 'Homepage' },
      { href: '/marketing/collections', label: 'Collections' },
      { href: '/marketing/media', label: 'Media Library' },
      { href: '/marketing/reviews', label: 'Reviews' },
    ],
  },
  {
    id: 'platform',
    label: 'Platform',
    icon: '⚙',
    children: [
      { href: '/releases', label: 'Releases', shortcut: 'G R' },
      { href: '/flags', label: 'Feature Flags', shortcut: 'G F' },
      { href: '/roles', label: 'Roles & Access' },
      { href: '/audit', label: 'Audit Log' },
      { href: '/settings', label: 'Settings', shortcut: 'G S' },
    ],
  },
];

function isGroupActive(pathname: string, group: NavGroup): boolean {
  return group.children.some(
    (child) => pathname === child.href || pathname.startsWith(child.href + '/')
  );
}

function isChildActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

const OPEN_GROUPS_KEY = 'nav-open-groups';

function loadOpenGroups(): Set<string> {
  try {
    const stored = localStorage.getItem(OPEN_GROUPS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return new Set<string>(parsed);
    }
  } catch {
    // ignore
  }
  return new Set<string>();
}

function saveOpenGroups(groups: Set<string>) {
  try {
    localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify([...groups]));
  } catch {
    // ignore
  }
}

export function SuperAdminNav({ role }: { role: string }) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set<string>());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // On mount: restore localStorage + auto-open active group
    const saved = loadOpenGroups();
    const active = NAV_GROUPS.filter((g) => isGroupActive(pathname, g)).map((g) => g.id);
    const merged = new Set<string>([...saved, ...active]);

    // If nothing saved yet, open overview + operations by default
    if (saved.size === 0) {
      merged.add('overview');
      merged.add('operations');
    }
    setOpenGroups(merged);
    setMounted(true);
  }, [pathname]);

  function toggle(id: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      saveOpenGroups(next);
      return next;
    });
  }

  // Avoid hydration mismatch — render open state only after mount
  if (!mounted) {
    return (
      <nav className="control-nav" aria-label="Super admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="nav-section" />
        ))}
      </nav>
    );
  }

  return (
    <nav className="control-nav" aria-label="Super admin navigation">
      {NAV_GROUPS.map((group) => {
        const groupActive = isGroupActive(pathname, group);
        const isOpen = openGroups.has(group.id);

        return (
          <details
            key={group.id}
            className="nav-section"
            open={isOpen}
            onToggle={(e) => {
              // sync open state without triggering re-render loop
              const opened = (e.currentTarget as HTMLDetailsElement).open;
              setOpenGroups((prev) => {
                const next = new Set(prev);
                if (opened) {
                  next.add(group.id);
                } else {
                  next.delete(group.id);
                }
                saveOpenGroups(next);
                return next;
              });
            }}
          >
            <summary
              className="nav-section-trigger"
              data-active={groupActive ? 'true' : 'false'}
              aria-expanded={isOpen}
            >
              <span className="nav-section-icon" aria-hidden="true">
                {group.icon}
              </span>
              <span className="nav-section-label">{group.label}</span>
              <svg
                className="nav-section-chevron"
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 4.5L6 8.5L10 4.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </summary>

            <div className="nav-section-items" role="list">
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
                  >
                    <span className="nav-item-label">{child.label}</span>
                    {child.shortcut && (
                      <span className="nav-item-badge" aria-label={`Shortcut: ${child.shortcut}`}>
                        {child.shortcut.split(' ').map((k, i) => (
                          <kbd key={i}>{k}</kbd>
                        ))}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </details>
        );
      })}

      {/* Role indicator at bottom */}
      <div className="nav-role-badge" title={`Signed in as: ${role}`}>
        <span className="nav-role-icon" aria-hidden="true">
          🔐
        </span>
        <span className="nav-role-label">{role.replaceAll('_', ' ')}</span>
      </div>
    </nav>
  );
}
