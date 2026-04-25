'use client';

import React from 'react';
import { PDP_CONTENT_WIDTH, PDP_SHORT_DESCRIPTION_TEXT } from './pdpTypography';

interface TourShortDescriptionSectionProps {
  description: string | null;
}

export function TourShortDescriptionSection({ description }: TourShortDescriptionSectionProps) {
  if (!description) return null;

  return (
    <section id="short-description" className="tour-pdp-section gyg-short-description py-5">
      <p className={`m-0 ${PDP_CONTENT_WIDTH} ${PDP_SHORT_DESCRIPTION_TEXT}`}>{description}</p>
    </section>
  );
}
