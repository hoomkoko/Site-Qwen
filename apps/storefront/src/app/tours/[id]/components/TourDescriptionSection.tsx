'use client';

import React from 'react';
import { sanitizeHtml } from '@/lib/security';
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
        className="prose prose-sm text-muted-foreground prose-p:my-4 prose-p:leading-8 prose-ul:my-4 prose-li:my-1 max-w-[760px] leading-relaxed"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(descriptionHtml) }}
      />
    </TourSectionShell>
  );
}
