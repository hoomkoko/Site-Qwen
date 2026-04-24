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
      <div className="grid gap-8 md:grid-cols-2">
        {inclusions.length > 0 ? (
          <div>
            <h3 className="text-foreground m-0 mb-4 text-sm font-black tracking-[0.06em] uppercase">
              Included
            </h3>
            <div className="border-border border-t">
              {inclusions.map((item, i) => (
                <div
                  key={`included-${i}`}
                  className="border-border flex items-start gap-3 border-b py-3 text-sm leading-relaxed"
                >
                  <Check size={16} className="text-marine mt-0.5 shrink-0" />
                  <span>{humanizeLabel(item)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {exclusions.length > 0 ? (
          <div>
            <h3 className="text-foreground m-0 mb-4 text-sm font-black tracking-[0.06em] uppercase">
              Not included
            </h3>
            <div className="border-border border-t">
              {exclusions.map((item, i) => (
                <div
                  key={`excluded-${i}`}
                  className="border-border flex items-start gap-3 border-b py-3 text-sm leading-relaxed"
                >
                  <X size={16} className="text-muted-foreground mt-0.5 shrink-0" />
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
