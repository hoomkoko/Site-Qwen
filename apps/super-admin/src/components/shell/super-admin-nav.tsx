'use client';

import { superAdminNavigation } from '@sealand/admin-sdk';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

function isActive(pathname: string, href: string, match: 'exact' | 'prefix') {
  if (match === 'exact') {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SuperAdminNav() {
  const pathname = usePathname();

  return (
    <nav className="control-nav" aria-label="Super admin navigation">
      {superAdminNavigation.map((group) => (
        <section key={group.title} className="control-nav-group">
          <p className="control-nav-title">{group.title}</p>
          <div className="control-nav-list">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href, item.match);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="control-nav-link"
                  data-active={active ? 'true' : 'false'}
                >
                  <span>{item.label}</span>
                  <small>{item.description}</small>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </nav>
  );
}
