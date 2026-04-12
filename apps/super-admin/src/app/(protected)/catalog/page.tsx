import Link from 'next/link';

import { catalogLanes } from '@/lib/super-admin-data';

const supportingCatalogRoutes = [
  { href: '/catalog/categories', label: 'Categories', description: 'Taxonomy governance' },
  {
    href: '/catalog/destinations',
    label: 'Destinations',
    description: 'Discovery destination metadata',
  },
  { href: '/catalog/locations', label: 'Locations', description: 'Meeting and pickup master data' },
] as const;

export default function CatalogPage() {
  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Catalog operating system</h1>
        </div>
        <p className="workspace-copy">
          Separate strategic catalog authoring from the storefront and operator admin. This area is
          where product shape, option structure, and release safety live.
        </p>
      </section>

      <section className="catalog-lane-grid">
        {catalogLanes.map((lane) => (
          <Link key={lane.title} href={lane.href} className="catalog-lane">
            <span>{lane.title}</span>
            <strong>{lane.description}</strong>
          </Link>
        ))}
      </section>

      <section className="workspace-panel studio-section">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Governed master data</span>
            <h2>Supporting catalog modules</h2>
          </div>
        </div>

        <div className="catalog-lane-grid">
          {supportingCatalogRoutes.map((route) => (
            <Link key={route.href} href={route.href} className="catalog-lane">
              <span>{route.label}</span>
              <strong>{route.description}</strong>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
