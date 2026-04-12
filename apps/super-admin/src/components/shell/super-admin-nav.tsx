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

export function SuperAdminNav({ role }: { role: string }) {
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
                  <span>
                    {item.label}
                    {item.status === 'scaffold' ? (
                      <small className="nav-status-pill">Scaffold</small>
                    ) : null}
                  </span>
                  <small>{item.description}</small>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      <section className="control-nav-group">
        <p className="control-nav-title">Role</p>
        <div className="control-nav-list">
          <div className="control-nav-link control-nav-link-static">
            <span>{role.replaceAll('_', ' ')}</span>
            <small>
              Current visibility is capability-aware and ready for broader RBAC expansion.
            </small>
          </div>
        </div>
      </section>
    </nav>
  );
}
