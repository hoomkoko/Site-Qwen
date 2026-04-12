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
  tight: 'mb-6 pb-6',
  default: 'mb-10 pb-10',
  airy: 'mb-14 pb-14',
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
  const header = title ? (
    <SectionHeader title={title} icon={icon} description={description} action={action} />
  ) : null;

  return (
    <section
      id={id}
      className={`${densityMap[density]} ${tone === 'plain' ? 'border-border border-b' : ''} ${className ?? ''}`}
    >
      {tone === 'carded' ? (
        <Card className="rounded-2xl p-5 shadow-[var(--shadow-card)]">
          {header}
          {children}
        </Card>
      ) : tone === 'soft' ? (
        <div className="rounded-xl bg-[var(--bg-section-alt)] p-5">
          {header}
          {children}
        </div>
      ) : (
        <>
          {header}
          {children}
        </>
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
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h3 className="text-foreground flex items-center gap-2 text-lg font-bold">
          {icon}
          {title}
        </h3>
        {description && <p className="text-muted-foreground mt-1 text-sm">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
