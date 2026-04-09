'use client';

import { Badge } from '@/components/ui/badge';

const TRUST_POINTS = [
  'Instant confirmation',
  'Flexible booking',
  'Curated local experiences',
  'Top-rated tours',
];

export function ToursDiscoveryHeader() {
  return (
    <section className="tours-discovery-header border-border/50 border-b bg-[linear-gradient(180deg,rgba(250,246,241,0.7)_0%,rgba(255,255,255,0.96)_72%)]">
      <div className="tours-discovery-header__inner sl-container sl-container--catalog py-6 sm:py-7">
        <div className="flex flex-col gap-4">
          <div className="tours-discovery-header__copy sl-section-header mb-0 max-w-[46rem]">
            <span className="sl-section-header__eyebrow">Istanbul discovery catalog</span>
            <h1 className="sl-section-header__title max-w-[34rem] text-[1.85rem] text-balance sm:text-[2.35rem]">
              Find the right Istanbul experience
            </h1>
            <p className="sl-section-header__subtitle max-w-[42rem] text-sm leading-6 text-pretty sm:text-base">
              Compare cruises, city tours, private yachts, and sunset experiences in one calmer
              catalog built for quick shortlist decisions.
            </p>
          </div>

          <div className="tours-discovery-header__trust flex flex-wrap gap-2">
            {TRUST_POINTS.map((label) => (
              <Badge
                key={label}
                variant="secondary"
                className="rounded-full px-3 py-1 text-[0.68rem] tracking-[0.14em] uppercase"
              >
                {label}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
