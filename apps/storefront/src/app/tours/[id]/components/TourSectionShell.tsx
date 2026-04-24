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
  tight: 'mb-5 pb-5',
  default: 'mb-8 pb-8',
  airy: 'mb-10 pb-10',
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
    <section
      id={id}
      className={`tour-pdp-section ${densityMap[density]} ${
        tone === 'plain' ? 'border-border border-b' : ''
      } ${className ?? ''}`}
    >
      {tone === 'carded' ? (
        <Card className="rounded-lg p-4 shadow-[var(--shadow-card)]">
          {title ? (
            <SectionHeader title={title} icon={icon} description={description} action={action} />
          ) : null}
          {children}
        </Card>
      ) : tone === 'soft' ? (
        <div className="rounded-lg bg-[var(--bg-section-alt)] p-4">
          {title ? (
            <SectionHeader title={title} icon={icon} description={description} action={action} />
          ) : null}
          {children}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-[180px_minmax(0,1fr)] md:gap-8">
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
    <div className="flex items-start justify-between gap-4 md:pr-3">
      <div className="min-w-0">
        <h2 className="text-foreground m-0 flex items-center gap-2 text-xl leading-tight font-black">
          {icon ? <span className="text-marine shrink-0">{icon}</span> : null}
          {title}
        </h2>
        {description && <p className="text-muted-foreground m-0 mt-2 text-sm">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
