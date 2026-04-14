'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

interface CommandItem {
  href: string;
  label: string;
  description: string;
  group: string;
  icon?: string;
  shortcut?: string;
}

const ROUTE_INVENTORY: CommandItem[] = [
  // Overview
  {
    href: '/',
    label: 'Overview',
    description: 'Operational dashboard',
    group: 'Overview',
    icon: '⌂',
  },
  // Operations
  {
    href: '/bookings',
    label: 'Bookings',
    description: 'Manage all bookings',
    group: 'Operations',
    icon: '📋',
    shortcut: 'G B',
  },
  {
    href: '/customers',
    label: 'Customers',
    description: 'Customer accounts & history',
    group: 'Operations',
    icon: '👤',
    shortcut: 'G C',
  },
  // Catalog
  {
    href: '/catalog/tours',
    label: 'Tour Catalog',
    description: 'Browse and manage tours',
    group: 'Catalog',
    icon: '🗺',
    shortcut: 'G T',
  },
  {
    href: '/catalog/tours/new',
    label: 'New Tour',
    description: 'Create a new tour listing',
    group: 'Catalog',
    icon: '+',
  },
  {
    href: '/catalog/categories',
    label: 'Categories',
    description: 'Category governance',
    group: 'Catalog',
    icon: '🏷',
  },
  // Revenue
  {
    href: '/pricing',
    label: 'Pricing Rules',
    description: 'Manage pricing and rate cards',
    group: 'Revenue',
    icon: '💰',
  },
  {
    href: '/availability',
    label: 'Availability',
    description: 'Schedule and capacity',
    group: 'Revenue',
    icon: '📅',
  },
  // Marketing
  {
    href: '/marketing/homepage',
    label: 'Homepage',
    description: 'Hero and featured content',
    group: 'Marketing',
    icon: '🏠',
  },
  {
    href: '/marketing/collections',
    label: 'Collections',
    description: 'Curated tour collections',
    group: 'Marketing',
    icon: '📚',
  },
  {
    href: '/marketing/media',
    label: 'Media Library',
    description: 'Image and asset management',
    group: 'Marketing',
    icon: '🖼',
  },
  {
    href: '/marketing/reviews',
    label: 'Reviews',
    description: 'Review moderation',
    group: 'Marketing',
    icon: '⭐',
  },
  // Platform
  {
    href: '/releases',
    label: 'Releases',
    description: 'Release pipeline and versioning',
    group: 'Platform',
    icon: '🚀',
    shortcut: 'G R',
  },
  {
    href: '/flags',
    label: 'Feature Flags',
    description: 'Toggle platform features',
    group: 'Platform',
    icon: '🚩',
    shortcut: 'G F',
  },
  {
    href: '/roles',
    label: 'Roles & Access',
    description: 'User roles and permissions',
    group: 'Platform',
    icon: '🔐',
  },
  {
    href: '/audit',
    label: 'Audit Log',
    description: 'Full audit trail',
    group: 'Platform',
    icon: '📜',
  },
  {
    href: '/settings',
    label: 'Settings',
    description: 'Platform configuration',
    group: 'Platform',
    icon: '⚙️',
    shortcut: 'G S',
  },
];

const RECENT_KEY = 'cmd-recent';
const MAX_RECENT = 5;

function saveRecent(item: CommandItem) {
  try {
    const stored = sessionStorage.getItem(RECENT_KEY);
    const recent: CommandItem[] = stored ? JSON.parse(stored) : [];
    const filtered = recent.filter((r) => r.href !== item.href);
    const next = [item, ...filtered].slice(0, MAX_RECENT);
    sessionStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function getRecent(): CommandItem[] {
  try {
    const stored = sessionStorage.getItem(RECENT_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

interface GroupedResults {
  group: string;
  items: CommandItem[];
}

export function SuperAdminCommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const filtered: GroupedResults[] = (() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      const recent = getRecent();
      const groups: GroupedResults[] = [];
      if (recent.length > 0) {
        groups.push({ group: 'Recent', items: recent });
      }
      // Show top pages when no query
      const grouped = ROUTE_INVENTORY.reduce<Record<string, CommandItem[]>>((acc, item) => {
        if (!acc[item.group]) acc[item.group] = [];
        acc[item.group].push(item);
        return acc;
      }, {});
      Object.entries(grouped).forEach(([group, items]) => {
        groups.push({ group, items: items.slice(0, 4) });
      });
      return groups;
    }

    const matched = ROUTE_INVENTORY.filter((item) =>
      [item.label, item.description, item.group].some((v) => v.toLowerCase().includes(q))
    );

    const grouped = matched.reduce<Record<string, CommandItem[]>>((acc, item) => {
      if (!acc[item.group]) acc[item.group] = [];
      acc[item.group].push(item);
      return acc;
    }, {});

    return Object.entries(grouped).map(([group, items]) => ({ group, items }));
  })();

  const flatItems = filtered.flatMap((g) => g.items);

  const openMenu = useCallback(() => {
    setOpen(true);
    setQuery('');
    setActiveIdx(0);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery('');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open ? closeMenu() : openMenu();
        return;
      }

      if (e.key === '/' && !typing && !open) {
        e.preventDefault();
        openMenu();
        return;
      }

      if (e.key === 'Escape' && open) {
        closeMenu();
        return;
      }

      if (!open) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, flatItems.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = flatItems[activeIdx];
        if (item) {
          saveRecent(item);
          closeMenu();
          window.location.href = item.href;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, openMenu, closeMenu, flatItems, activeIdx]);

  // reset active index when results change
  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) {
    return (
      <button
        type="button"
        className="toolbar-search-trigger"
        onClick={openMenu}
        aria-label="Open command menu (Ctrl+K)"
      >
        <svg
          className="toolbar-search-icon"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M10.5 10.5L14 14"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        <span>Search or jump to…</span>
        <span className="toolbar-search-shortcut">
          <kbd>⌘</kbd>
          <kbd>K</kbd>
        </span>
      </button>
    );
  }

  let flatIdx = 0;

  return (
    <>
      <div
        ref={overlayRef}
        className="command-menu-overlay"
        onClick={closeMenu}
        role="presentation"
      />
      <div
        className="command-menu-popover"
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
      >
        <div className="command-menu-input-row">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            style={{ flexShrink: 0, color: 'var(--muted)' }}
          >
            <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M10.5 10.5L14 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, actions, settings…"
            autoComplete="off"
            aria-label="Command search"
          />
          <kbd onClick={closeMenu} style={{ cursor: 'pointer' }}>
            Esc
          </kbd>
        </div>

        <div className="command-menu-results" role="listbox" aria-label="Search results">
          {filtered.length === 0 && (
            <div
              style={{
                padding: '24px',
                textAlign: 'center',
                color: 'var(--muted)',
                fontSize: '0.875rem',
              }}
            >
              No results for &ldquo;{query}&rdquo;
            </div>
          )}
          {filtered.map(({ group, items }) => (
            <div key={group}>
              <div className="command-menu-group-label">{group}</div>
              {items.map((item) => {
                const idx = flatIdx++;
                const isActive = idx === activeIdx;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="command-menu-item"
                    data-active={isActive ? 'true' : 'false'}
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      saveRecent(item);
                      closeMenu();
                    }}
                    onMouseEnter={() => setActiveIdx(idx)}
                  >
                    <div className="command-menu-item-main">
                      {item.icon && (
                        <span style={{ fontSize: '0.9rem', flexShrink: 0 }} aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <strong>{item.label}</strong>
                      <span>{item.description}</span>
                    </div>
                    {item.shortcut && (
                      <div className="command-menu-item-meta">
                        {item.shortcut.split(' ').map((k, i) => (
                          <kbd key={i}>{k}</kbd>
                        ))}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        <div className="command-menu-hint">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </div>
    </>
  );
}
