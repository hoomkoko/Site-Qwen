'use client';

import React from 'react';
import { Info } from 'lucide-react';
import { sanitizeHtml } from '@/lib/security';
import { TourSectionShell } from './TourSectionShell';

interface TourDescriptionSectionProps {
  descriptionHtml: string;
  uiText: (key: string, fallback: string) => string;
}

export function TourDescriptionSection({ descriptionHtml, uiText }: TourDescriptionSectionProps) {
  if (!descriptionHtml) return null;

  return (
    <TourSectionShell
      id="description"
      title={uiText('full_description', 'Overview')}
      icon={<Info size={22} />}
    >
      <div
        className="prose prose-sm text-muted-foreground max-w-none leading-relaxed"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(descriptionHtml) }}
      />
    </TourSectionShell>
  );
}
