'use client';
import Link from 'next/link';

interface Props {
  title: string;
  category?: string;
  t: (key: string) => string;
}

export function ExperienceBreadcrumbs({ title, category, t }: Props) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  return (
    <nav className="pdp-breadcrumbs" aria-label="Breadcrumb">
      <Link href="/">{uiText('home', 'Home')}</Link>
      <span className="pdp-breadcrumbs__sep" aria-hidden>&rsaquo;</span>
      <Link href="/tours">{uiText('tours', 'Tours')}</Link>
      {category && (
        <>
          <span className="pdp-breadcrumbs__sep" aria-hidden>&rsaquo;</span>
          <span>{category}</span>
        </>
      )}
      <span className="pdp-breadcrumbs__sep" aria-hidden>&rsaquo;</span>
      <span className="pdp-breadcrumbs__current">{title}</span>
    </nav>
  );
}
