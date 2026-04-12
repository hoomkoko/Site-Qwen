'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import type { PdpFactItem } from '../lib/pdp-view-model';

const VISIBLE_CHIP_IDS = new Set(['cancellation', 'ticket_type', 'pickup', 'accessibility']);

interface TourQuickFactsCardProps {
  aboutActivityItems: PdpFactItem[];
}

export function TourQuickFactsCard({ aboutActivityItems }: TourQuickFactsCardProps) {
  const chips = aboutActivityItems.filter((item) => VISIBLE_CHIP_IDS.has(item.id));
  if (chips.length === 0) return null;

  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {chips.map((item) => (
        <Badge key={item.id} variant="secondary" className="gap-1.5 px-3 py-1.5 text-sm">
          <item.icon size={14} className="text-muted-foreground" />
          <span>
            <strong>{item.label}:</strong> {item.value}
          </span>
        </Badge>
      ))}
    </div>
  );
}
