'use client';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface Props {
  title: string;
  category?: string;
  t: (key: string) => string;
}

export function ExperienceBreadcrumbs({ title, category, t }: Props) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  return (
    <nav className="pdp-breadcrumbs" aria-label="Breadcrumb">
      <Link href="/" className="pdp-breadcrumbs__link">{uiText('home', 'Home')}</Link>
      <ChevronRight size={10} className="pdp-breadcrumbs__sep" aria-hidden={true} />
      <Link href="/tours" className="pdp-breadcrumbs__link">{uiText('tours', 'Tours')}</Link>
      {category && (
        <>
          <ChevronRight size={10} className="pdp-breadcrumbs__sep" aria-hidden={true} />
          <span className="pdp-breadcrumbs__link">{category}</span>
        </>
      )}
      <ChevronRight size={10} className="pdp-breadcrumbs__sep" aria-hidden={true} />
      <span className="pdp-breadcrumbs__current">{title}</span>
    </nav>
  );
}
