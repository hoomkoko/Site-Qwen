'use client';

import { superAdminQuickCreateItems, superAdminRouteInventory } from '@sealand/admin-sdk';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

export function SuperAdminCommandMenu() {
  const [query, setQuery] = useState('');
  const menuRef = useRef<HTMLDetailsElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const items = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const source = [
      ...superAdminRouteInventory.map((item) => ({
        href: item.href,
        label: item.label,
        description: item.description,
        meta: item.group,
      })),
      ...superAdminQuickCreateItems.map((item) => ({
        href: item.href,
        label: item.label,
        description: item.description,
        meta: 'quick create',
      })),
    ];

    if (!normalized) {
      return source.slice(0, 10);
    }

    return source.filter((item) =>
      [item.label, item.description, item.meta].some((value) =>
        value.toLowerCase().includes(normalized)
      )
    );
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTypingContext =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (menuRef.current) {
          menuRef.current.open = true;
        }
        searchInputRef.current?.focus();
        return;
      }

      if (event.key === '/' && !isTypingContext) {
        event.preventDefault();
        if (menuRef.current) {
          menuRef.current.open = true;
        }
        searchInputRef.current?.focus();
        return;
      }

      if (event.key === 'Escape' && menuRef.current?.open) {
        menuRef.current.open = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <details className="command-menu" ref={menuRef}>
      <summary className="control-secondary-link">Command menu</summary>
      <div className="command-menu-popover">
        <label className="field">
          <span>Search routes and quick actions</span>
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find tours, releases, settings, or create actions"
          />
        </label>
        <small className="field-hint">
          Shortcuts: Ctrl/Cmd+K to open, / to focus, Esc to close.
        </small>

        <div className="command-menu-results">
          {items.map((item) => (
            <Link key={`${item.meta}-${item.href}`} href={item.href} className="command-menu-item">
              <strong>{item.label}</strong>
              <span>{item.description}</span>
              <small>{item.meta}</small>
            </Link>
          ))}
        </div>
      </div>
    </details>
  );
}
