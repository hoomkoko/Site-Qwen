'use client';

import { superAdminQuickCreateItems, superAdminRouteInventory } from '@sealand/admin-sdk';
import Link from 'next/link';
import { useMemo, useState } from 'react';

export function SuperAdminCommandMenu() {
  const [query, setQuery] = useState('');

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

  return (
    <details className="command-menu">
      <summary className="control-secondary-link">Command menu</summary>
      <div className="command-menu-popover">
        <label className="field">
          <span>Search routes and quick actions</span>
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find tours, releases, settings, or create actions"
          />
        </label>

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
