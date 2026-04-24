'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { TourSectionShell } from './TourSectionShell';

interface TourIncludesExcludesSectionProps {
  inclusions: string[];
  exclusions: string[];
  uiText: (key: string, fallback: string) => string;
}

export function TourIncludesExcludesSection({
  inclusions,
  exclusions,
  uiText,
}: TourIncludesExcludesSectionProps) {
  if (!inclusions.length && !exclusions.length) return null;

  return (
    <TourSectionShell id="includes" title={uiText('includes', 'Includes')}>
      <div className="grid gap-2">
        {inclusions.map((item, i) => (
          <div key={`included-${i}`} className="flex items-start gap-3 text-sm leading-relaxed">
            <Check size={16} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
            <span>{humanizeLabel(item)}</span>
          </div>
        ))}
        {exclusions.map((item, i) => (
          <div key={`excluded-${i}`} className="flex items-start gap-3 text-sm leading-relaxed">
            <X size={16} className="mt-0.5 shrink-0 text-[var(--color-error)]" />
            <span>{humanizeLabel(item)}</span>
          </div>
        ))}
      </div>
    </TourSectionShell>
  );
}
