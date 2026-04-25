'use client';

import React from 'react';
import { Timer, PartyPopper, Zap, Ship } from 'lucide-react';
import { PDP_CONTENT_TEXT } from './pdpTypography';
import { TourSectionShell } from './TourSectionShell';

interface TourAboutActivityProps {
  duration?: string;
  languages?: string[];
  confirmationLabel?: string | null;
  capacityLabel?: string | null;
  guideLabel?: string | null;
}

export function TourAboutActivity({
  duration,
  languages,
  confirmationLabel,
  capacityLabel,
  guideLabel,
}: TourAboutActivityProps) {
  const languageLabel = languages?.length ? languages.join(', ') : null;
  const items = [
    duration
      ? {
          icon: <Timer size={20} />,
          label: `Duration: ${duration}`,
          sub: null,
        }
      : null,
    languageLabel
      ? {
          icon: <PartyPopper size={20} />,
          label: guideLabel || 'Guide language',
          sub: languageLabel,
        }
      : null,
    confirmationLabel
      ? {
          icon: <Zap size={20} />,
          label: confirmationLabel,
          sub: null,
        }
      : null,
    capacityLabel
      ? {
          icon: <Ship size={20} />,
          label: capacityLabel,
          sub: null,
        }
      : null,
  ].filter(Boolean) as { icon: React.ReactNode; label: string; sub: string | null }[];

  if (items.length === 0) return null;

  return (
    <TourSectionShell id="about" tone="carded" density="tight">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex items-start gap-3">
            <div className="bg-muted text-foreground inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              {item.icon}
            </div>
            <div>
              <p className={`m-0 ${PDP_CONTENT_TEXT}`}>{item.label}</p>
              {item.sub ? <p className={`m-0 ${PDP_CONTENT_TEXT}`}>{item.sub}</p> : null}
            </div>
          </div>
        ))}
      </div>
    </TourSectionShell>
  );
}
