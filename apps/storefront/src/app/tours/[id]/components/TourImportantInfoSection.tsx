'use client';

import React from 'react';
import { Info, Backpack, Ban, AlertCircle } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { TourSectionShell } from './TourSectionShell';

interface TourImportantInfoSectionProps {
  whatToBring: string[];
  notAllowed: string[];
  notSuitableFor: string[];
  knowBeforeYouGo: string[];
  uiText: (key: string, fallback: string) => string;
}

interface InfoGroupProps {
  title: string;
  items: string[];
  dotColor: string;
  icon: React.ReactNode;
}

function InfoGroup({ title, items, dotColor, icon }: InfoGroupProps) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-bold">
        {icon}
        {title}
      </h4>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {items.map((item, i) => (
          <li key={i} className="text-body flex items-start gap-2.5 text-sm">
            <span
              className="mt-[0.35rem] h-2 w-2 shrink-0 rounded-full"
              style={{ background: dotColor }}
            />
            {humanizeLabel(item)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TourImportantInfoSection({
  whatToBring,
  notAllowed,
  notSuitableFor,
  knowBeforeYouGo,
  uiText,
}: TourImportantInfoSectionProps) {
  const hasContent =
    whatToBring.length > 0 ||
    notAllowed.length > 0 ||
    notSuitableFor.length > 0 ||
    knowBeforeYouGo.length > 0;

  if (!hasContent) return null;

  const hasTopGrid = whatToBring.length > 0 || notAllowed.length > 0 || notSuitableFor.length > 0;

  return (
    <TourSectionShell
      id="important-info"
      title={uiText('important_info', 'Important information')}
      icon={<Info size={22} />}
      tone="soft"
    >
      {hasTopGrid && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoGroup
            title={uiText('what_to_bring', 'What to bring')}
            items={whatToBring}
            dotColor="var(--color-info)"
            icon={<Backpack size={18} className="shrink-0 text-[var(--color-info)]" />}
          />
          <InfoGroup
            title={uiText('not_allowed', 'Not allowed')}
            items={notAllowed}
            dotColor="var(--color-warning)"
            icon={<Ban size={18} className="shrink-0 text-[var(--color-warning)]" />}
          />
          <InfoGroup
            title={uiText('not_suitable_for', 'Not suitable for')}
            items={notSuitableFor}
            dotColor="var(--color-error)"
            icon={<AlertCircle size={18} className="shrink-0 text-[var(--color-error)]" />}
          />
        </div>
      )}

      {knowBeforeYouGo.length > 0 && (
        <div className={hasTopGrid ? 'border-border mt-6 border-t pt-6' : ''}>
          <h4 className="text-foreground mb-3 text-sm font-bold">
            {uiText('know_before_you_go', 'Know before you go')}
          </h4>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {knowBeforeYouGo.map((item, i) => (
              <li key={i} className="text-muted-foreground flex items-start gap-2.5 text-sm">
                <span className="mt-[0.35rem] h-2 w-2 shrink-0 rounded-full bg-[var(--border-strong)]" />
                {humanizeLabel(item)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </TourSectionShell>
  );
}
