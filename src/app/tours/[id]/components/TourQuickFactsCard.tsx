'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import type { PdpFactItem } from '../lib/pdp-view-model';

interface TourQuickFactsCardProps {
  aboutActivityItems: PdpFactItem[];
}

export function TourQuickFactsCard({ aboutActivityItems }: TourQuickFactsCardProps) {
  if (aboutActivityItems.length === 0) return null;

  return (
    <>
      {/* Trust Meta Row */}
      <div className="border-border mb-6 flex flex-wrap gap-4 border-b pb-6">
        {aboutActivityItems.slice(0, 5).map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-sm">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.label.includes('Cancel') ? 'bg-[var(--bg-success)] text-[var(--color-success)]' : 'bg-muted text-muted-foreground'}`}
            >
              <item.icon size={16} />
            </div>
            <span className="text-foreground">{item.value}</span>
          </div>
        ))}
      </div>

      {/* Quick Facts Chips */}
      <div className="mb-6 flex flex-wrap gap-2">
        {aboutActivityItems.map((item) => (
          <Badge key={item.label} variant="secondary" className="gap-1.5 px-3 py-1.5 text-sm">
            <item.icon size={14} className="text-muted-foreground" />
            <span>
              <strong>{item.label}:</strong> {item.value}
            </span>
          </Badge>
        ))}
      </div>
    </>
  );
}
