'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

import { useSuperAdminTelemetry } from '@/components/telemetry/super-admin-telemetry';
import { SUPER_ADMIN_COMMAND_PALETTE_ITEMS } from './super-admin-route-inventory';

interface CommandItem {
  href: string;
  label: string;
  description: string;
  group: string;
  icon: string;
  shortcut?: string;
  primary?: boolean;
}

interface GroupedResults {
  group: string;
  items: CommandItem[];
}

const RECENT_KEY = 'super-admin-command-recent';
const MAX_RECENT = 6;

function saveRecent(item: CommandItem) {
  try {
    const raw = sessionStorage.getItem(RECENT_KEY);
    const recent: CommandItem[] = raw ? JSON.parse(raw) : [];
    const deduped = recent.filter((entry) => entry.href !== item.href);
    const next = [item, ...deduped].slice(0, MAX_RECENT);
    sessionStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    // ignore storage errors
    return [];
  }
}

function readRecent() {
  try {
    const raw = sessionStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as CommandItem[]) : [];
  } catch {
    return [];
  }
}

function groupInventory(items: readonly CommandItem[]) {
  const grouped = new Map<string, CommandItem[]>();
  for (const item of items) {
    if (!grouped.has(item.group)) {
      grouped.set(item.group, []);
    }
    grouped.get(item.group)?.push(item);
  }

  return [...grouped.entries()].map(([group, groupItems]) => ({
    group,
    items: [...groupItems].sort((left, right) => {
      if (left.primary && !right.primary) return -1;
      if (!left.primary && right.primary) return 1;
      return left.label.localeCompare(right.label);
    }),
  }));
}

export function SuperAdminCommandMenu() {
  const { trackAction } = useSuperAdminTelemetry();
  const commandItems = SUPER_ADMIN_COMMAND_PALETTE_ITEMS as readonly CommandItem[];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentItems, setRecentItems] = useState<CommandItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const listboxId = useId();

  const filtered = useMemo<GroupedResults[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const groups: GroupedResults[] = [];
      if (recentItems.length > 0) {
        groups.push({ group: 'Recent', items: recentItems });
      }

      const groupedDefaults = groupInventory(commandItems).map((group) => ({
        ...group,
        items: group.items.slice(0, 3),
      }));

      return groups.concat(groupedDefaults);
    }

    const matched = commandItems.filter((item) =>
      [item.label, item.description, item.group, item.href].some((value) =>
        value.toLowerCase().includes(q)
      )
    );

    return groupInventory(matched);
  }, [commandItems, query, recentItems]);

  const flatItems = filtered.flatMap((group) => group.items);

  const openMenu = useCallback(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    setOpen(true);
    setQuery('');
    setActiveIndex(0);
    trackAction('command_menu_opened');
    window.setTimeout(() => inputRef.current?.focus(), 10);
  }, [trackAction]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
    const restoreTarget = restoreFocusRef.current;
    if (restoreTarget?.isConnected) {
      window.setTimeout(() => restoreTarget.focus(), 0);
    }
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setRecentItems(readRecent());
    }, 0);

    return () => window.clearTimeout(handle);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (open) {
          closeMenu();
        } else {
          openMenu();
        }
        return;
      }

      if (event.key === '/' && !typing && !open) {
        event.preventDefault();
        openMenu();
        return;
      }

      if (!open) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        return;
      }

      if (event.key === 'Tab') {
        const root = popoverRef.current;
        if (!root) return;
        const focusable = root.querySelectorAll<HTMLElement>(
          'button, [href], input, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => Math.min(prev + 1, Math.max(flatItems.length - 1, 0)));
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) => Math.max(prev - 1, 0));
      }

      if (event.key === 'Home') {
        event.preventDefault();
        setActiveIndex(0);
      }

      if (event.key === 'End') {
        event.preventDefault();
        setActiveIndex(Math.max(flatItems.length - 1, 0));
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        const selected = flatItems[activeIndex];
        if (selected) {
          setRecentItems(saveRecent(selected));
          closeMenu();
          trackAction('command_menu_navigated', {
            destination: selected.href,
          });
          window.location.href = selected.href;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, closeMenu, flatItems, open, openMenu, trackAction]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeOption = resultsRef.current?.querySelector<HTMLElement>(
      `[data-command-index="${activeIndex}"]`
    );
    activeOption?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) {
    return (
      <button
        type="button"
        className="toolbar-search-trigger"
        onClick={openMenu}
        aria-label="Open command menu"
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
        <span>Search routes, tools, and commands</span>
        <span className="toolbar-search-shortcut">
          <kbd>Ctrl</kbd>
          <kbd>K</kbd>
        </span>
      </button>
    );
  }

  let linearIndex = 0;

  return (
    <>
      <button
        type="button"
        className="command-menu-overlay"
        onClick={closeMenu}
        aria-label="Close"
      />

      <div
        ref={popoverRef}
        className="command-menu-popover"
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
      >
        <div className="command-menu-input-row">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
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
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find pages, actions, settings"
            autoComplete="off"
            aria-label="Search command menu"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={
              flatItems.length > 0 ? `${listboxId}-option-${Math.max(activeIndex, 0)}` : undefined
            }
          />

          <button
            type="button"
            className="command-menu-close"
            onClick={closeMenu}
            aria-label="Close menu"
          >
            Esc
          </button>
        </div>

        <div
          ref={resultsRef}
          id={listboxId}
          className="command-menu-results"
          role="listbox"
          aria-label="Command results"
        >
          {filtered.length === 0 && (
            <div className="command-menu-empty">No results for &ldquo;{query}&rdquo;</div>
          )}

          {filtered.map((group) => (
            <section key={group.group} className="command-menu-group">
              <h3 className="command-menu-group-label">{group.group}</h3>
              {group.items.map((item) => {
                const index = linearIndex++;
                const active = index === activeIndex;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    id={`${listboxId}-option-${index}`}
                    className="command-menu-item"
                    data-active={active ? 'true' : 'false'}
                    data-command-index={index}
                    role="option"
                    aria-selected={active}
                    tabIndex={active ? 0 : -1}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => {
                      setRecentItems(saveRecent(item));
                      closeMenu();
                      trackAction('command_menu_navigated', {
                        destination: item.href,
                      });
                    }}
                  >
                    <div className="command-menu-item-main">
                      <span className="command-menu-item-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      <div className="command-menu-item-copy">
                        <strong>{item.label}</strong>
                        <span>{item.description}</span>
                      </div>
                    </div>

                    {item.shortcut && (
                      <span className="command-menu-item-shortcut">{item.shortcut}</span>
                    )}
                  </Link>
                );
              })}
            </section>
          ))}
        </div>

        <div className="command-menu-hint">
          <span>
            <kbd>^</kbd>
            <kbd>v</kbd> Move
          </span>
          <span>
            <kbd>Enter</kbd> Open
          </span>
          <span>
            <kbd>?</kbd> Help
          </span>
          <span>
            <kbd>Esc</kbd> Close
          </span>
        </div>
      </div>
    </>
  );
}
