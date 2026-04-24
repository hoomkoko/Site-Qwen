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
      <div className="grid max-w-[760px] gap-5">
        {inclusions.length > 0 ? (
          <div>
            <div className="grid gap-2">
              {inclusions.map((item, i) => (
                <div
                  key={`included-${i}`}
                  className="text-foreground flex items-start gap-3 text-sm leading-relaxed"
                >
                  <Check size={16} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                  <span>{humanizeLabel(item)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {exclusions.length > 0 ? (
          <div>
            <h3 className="text-foreground m-0 mb-3 text-sm font-black">Not included</h3>
            <div className="grid gap-2">
              {exclusions.map((item, i) => (
                <div
                  key={`excluded-${i}`}
                  className="text-foreground flex items-start gap-3 text-sm leading-relaxed"
                >
                  <X size={16} className="mt-0.5 shrink-0 text-[var(--color-error)]" />
                  <span>{humanizeLabel(item)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </TourSectionShell>
  );
}
