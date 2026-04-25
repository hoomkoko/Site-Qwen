'use client';

import React from 'react';
import { sanitizeHtml } from '@/lib/security';
import { PDP_CONTENT_HTML } from './pdpTypography';
import { TourSectionShell } from './TourSectionShell';

interface TourDescriptionSectionProps {
  descriptionHtml: string;
  uiText: (key: string, fallback: string) => string;
}

export function TourDescriptionSection({ descriptionHtml, uiText }: TourDescriptionSectionProps) {
  if (!descriptionHtml) return null;

  return (
    <TourSectionShell id="description" title={uiText('full_description', 'Full description')}>
      <div
        className={PDP_CONTENT_HTML}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(descriptionHtml) }}
      />
    </TourSectionShell>
  );
}
