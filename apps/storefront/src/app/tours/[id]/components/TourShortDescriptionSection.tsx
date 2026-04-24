'use client';

import React from 'react';
import { TourSectionShell } from './TourSectionShell';

interface TourShortDescriptionSectionProps {
  description: string | null;
}

export function TourShortDescriptionSection({ description }: TourShortDescriptionSectionProps) {
  if (!description) return null;

  return (
    <TourSectionShell id="short-description" title="Overview" density="tight">
      <p className="text-foreground m-0 max-w-[760px] text-lg leading-8 font-medium sm:text-xl sm:leading-9">
        {description}
      </p>
    </TourSectionShell>
  );
}
