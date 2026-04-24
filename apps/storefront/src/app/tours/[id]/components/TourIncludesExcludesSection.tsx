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
      <div className="grid gap-5 sm:grid-cols-2">
        {inclusions.length > 0 && (
          <div className="border-border rounded-lg border p-4">
            <h4 className="text-foreground mb-3 text-sm font-black">Included</h4>
            {inclusions.map((item, i) => (
              <div key={i} className="mb-2 flex items-start gap-2 text-sm">
                <Check size={16} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                <span className="line-clamp-3">{humanizeLabel(item)}</span>
              </div>
            ))}
          </div>
        )}
        {exclusions.length > 0 && (
          <div className="border-border rounded-lg border p-4">
            <h4 className="text-foreground mb-3 text-sm font-black">Not included</h4>
            {exclusions.map((item, i) => (
              <div key={i} className="mb-2 flex items-start gap-2 text-sm">
                <X size={16} className="mt-0.5 shrink-0 text-[var(--color-error)]" />
                <span className="line-clamp-3">{humanizeLabel(item)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </TourSectionShell>
  );
}
