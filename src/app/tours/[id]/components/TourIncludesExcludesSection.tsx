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
    <TourSectionShell
      id="includes"
      title={uiText('whats_included', "What's included")}
      icon={<Check size={22} />}
    >
      <div className="grid gap-8 sm:grid-cols-2">
        {inclusions.length > 0 && (
          <div>
            <div className="mb-3 font-bold text-[var(--color-success)]">
              {uiText('included', 'Included')}
            </div>
            {inclusions.map((item, i) => (
              <div key={i} className="mb-2 flex items-start gap-2 text-sm">
                <Check size={16} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                <span>{humanizeLabel(item)}</span>
              </div>
            ))}
          </div>
        )}
        {exclusions.length > 0 && (
          <div>
            <div className="mb-3 font-bold text-[var(--color-error)]">
              {uiText('not_included', 'Not included')}
            </div>
            {exclusions.map((item, i) => (
              <div key={i} className="mb-2 flex items-start gap-2 text-sm">
                <X size={16} className="mt-0.5 shrink-0 text-[var(--color-error)]" />
                <span>{humanizeLabel(item)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </TourSectionShell>
  );
}
