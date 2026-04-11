'use client';

import React from 'react';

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
    <div className="border-border fixed right-0 bottom-0 left-0 z-30 flex items-center justify-between border-t bg-white px-4 py-3 shadow-xl md:hidden">
      <div>
        <div className="text-muted-foreground text-xs">From</div>
        <div className="text-foreground text-lg font-black">
          {formatPrice(totalPrice || fallbackPrice)}
        </div>
      </div>
      <button
        className="bg-marine hover:bg-marine/90 rounded-xl px-6 py-3 text-base font-bold text-white shadow-md transition-colors"
        onClick={() =>
          document
            .querySelector('[data-booking-card]')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      >
        Reserve Now
      </button>
    </div>
  );
}
