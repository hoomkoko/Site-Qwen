'use client';

import React from 'react';
import { Button } from '@/components/ui/button';

interface TourStickyMobileBarProps {
  totalPrice: number;
  fallbackPrice: number;
  formatPrice: (n: number) => string;
}

export function TourStickyMobileBar({
  totalPrice,
  fallbackPrice,
  formatPrice,
}: TourStickyMobileBarProps) {
  return (
    <div className="tour-sticky-mobile-bar border-border bg-background fixed right-0 bottom-0 left-0 z-30 flex items-center justify-between border-t px-4 py-3 shadow-[var(--shadow-sticky)] md:hidden">
      <div>
        <div className="text-muted-foreground text-xs">From</div>
        <div className="text-foreground text-lg font-black">
          {formatPrice(Number.isFinite(totalPrice) ? totalPrice : fallbackPrice)}
        </div>
      </div>
      <Button
        className="bg-marine hover:bg-marine/90 rounded-xl px-6 py-3 text-base font-bold text-white shadow-md"
        onClick={() =>
          document
            .querySelector('[data-booking-card]')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      >
        Reserve Now
      </Button>
    </div>
  );
}
