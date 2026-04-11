import React from 'react';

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

const toneMap: Record<SectionTone, string> = {
  plain: 'border-border border-b',
  carded: 'border-border rounded-2xl border bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)]',
  soft: 'rounded-xl bg-[var(--bg-section-alt)] p-5',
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
      className={`${densityMap[density]} ${tone === 'plain' ? toneMap.plain : ''} ${className ?? ''}`}
    >
      {tone !== 'plain' ? (
        <div className={toneMap[tone]}>
          {title && (
            <SectionHeader title={title} icon={icon} description={description} action={action} />
          )}
          {children}
        </div>
      ) : (
        <>
          {title && (
            <SectionHeader title={title} icon={icon} description={description} action={action} />
          )}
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
