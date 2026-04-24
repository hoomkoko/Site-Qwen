'use client';

import React from 'react';

interface TourShortDescriptionSectionProps {
  description: string | null;
}

export function TourShortDescriptionSection({ description }: TourShortDescriptionSectionProps) {
  if (!description) return null;

  return (
    <section id="short-description" className="tour-pdp-section gyg-short-description py-5">
      <p className="text-foreground m-0 max-w-[760px] text-base leading-7 font-semibold">
        {description}
      </p>
    </section>
  );
}
