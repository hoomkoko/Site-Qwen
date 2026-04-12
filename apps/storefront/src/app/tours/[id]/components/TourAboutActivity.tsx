'use client';

import React from 'react';
import { Timer, PartyPopper, Zap, Ship } from 'lucide-react';
import { TourSectionShell } from './TourSectionShell';

interface TourAboutActivityProps {
  duration?: string;
  languages?: string[];
  isPrivate?: boolean;
  instantConfirmation?: boolean;
}

export function TourAboutActivity({
  duration,
  languages,
  isPrivate,
  instantConfirmation,
}: TourAboutActivityProps) {
  const items: { icon: React.ReactNode; label: string; sub: string }[] = [
    {
      icon: <Timer size={20} />,
      label: `Duration: ${duration || 'See options'}`,
      sub: 'Check availability to see starting times.',
    },
    {
      icon: <PartyPopper size={20} />,
      label: 'Live tour guide',
      sub: languages?.length ? languages.join(', ') : 'English',
    },
    {
      icon: <Zap size={20} />,
      label: instantConfirmation ? 'Instant confirmation' : 'Confirmation within 24h',
      sub: "Don't wait—get your tickets right away.",
    },
    {
      icon: <Ship size={20} />,
      label: isPrivate ? 'Private group' : 'Small group',
      sub: isPrivate ? 'Only you and your party.' : 'Max group size applies.',
    },
  ];

  return (
    <TourSectionShell id="about" tone="carded" density="tight">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex items-start gap-3">
            <div className="bg-muted text-foreground inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              {item.icon}
            </div>
            <div>
              <p className="text-foreground m-0 text-sm font-semibold">{item.label}</p>
              <p className="text-muted-foreground m-0 text-xs">{item.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </TourSectionShell>
  );
}
