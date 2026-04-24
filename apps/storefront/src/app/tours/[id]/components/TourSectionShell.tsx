import React from 'react';
import { Card } from '@/components/ui/card';

export type SectionTone = 'plain' | 'carded' | 'soft';
export type SectionDensity = 'tight' | 'default' | 'airy';

interface TourSectionShellProps {
  id?: string;
  title?: string;
  icon?: React.ReactNode;
  description?: string | null;
  action?: React.ReactNode;
  children: React.ReactNode;
  density?: SectionDensity;
  tone?: SectionTone;
  className?: string;
}

const densityMap: Record<SectionDensity, string> = {
  tight: 'py-5',
  default: 'py-7',
  airy: 'py-9',
};

export function TourSectionShell({
  id,
  title,
  icon,
  description,
  action,
  children,
  density = 'default',
  tone = 'plain',
  className,
}: TourSectionShellProps) {
  return (
    <section id={id} className={`tour-pdp-section ${densityMap[density]} ${className ?? ''}`}>
      {tone === 'carded' ? (
        <Card className="rounded-xl p-5 shadow-none">
          {title ? (
            <SectionHeader title={title} icon={icon} description={description} action={action} />
          ) : null}
          {children}
        </Card>
      ) : tone === 'soft' ? (
        <div className="rounded-xl bg-[var(--bg-section-alt)] p-5">
          {title ? (
            <SectionHeader title={title} icon={icon} description={description} action={action} />
          ) : null}
          {children}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[150px_minmax(0,1fr)] md:gap-9 lg:grid-cols-[160px_minmax(0,1fr)]">
          {title ? (
            <SectionHeader title={title} icon={icon} description={description} action={action} />
          ) : (
            <div aria-hidden="true" />
          )}
          <div className="min-w-0">{children}</div>
        </div>
      )}
    </section>
  );
}

function SectionHeader({
  title,
  icon,
  description,
  action,
}: {
  title: string;
  icon?: React.ReactNode;
  description?: string | null;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 md:pr-2">
      <div className="min-w-0">
        <h2 className="text-foreground m-0 flex items-center gap-2 text-2xl leading-tight font-black">
          {icon ? <span className="text-marine shrink-0">{icon}</span> : null}
          {title}
        </h2>
        {description && (
          <p className="text-muted-foreground m-0 mt-2 text-sm leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
