import Link from 'next/link';

import { catalogLanes } from '@/lib/super-admin-data';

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
    </div>
  );
}
