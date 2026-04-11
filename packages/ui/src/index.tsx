import type { ReactNode } from 'react';

export function SurfaceChip({ children }: { children: ReactNode }) {
  return <span className="surface-chip">{children}</span>;
}

export function SectionCard({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="section-card">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
