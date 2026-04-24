'use client';

import React from 'react';

interface TourShortDescriptionSectionProps {
  description: string | null;
}

export function TourShortDescriptionSection({ description }: TourShortDescriptionSectionProps) {
  if (!description) return null;

  return (
    <section
      id="short-description"
      className="tour-pdp-section border-border mb-8 border-b pb-8 md:pl-[208px]"
    >
      <p className="text-foreground m-0 max-w-3xl text-base leading-7 sm:text-lg sm:leading-8">
        {description}
      </p>
    </section>
  );
}
