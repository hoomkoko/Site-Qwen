'use client';

import { Badge } from '@/components/ui/badge';

const TRUST_POINTS = ['Instant confirmation', 'Flexible booking', 'Curated local experiences'];

export function ToursDiscoveryHeader() {
  return (
    <section className="tours-discovery-header border-border/40 border-b bg-[linear-gradient(180deg,rgba(250,246,241,0.55),rgba(255,255,255,0.98))]">
      <div className="sl-container sl-container--catalog py-3 sm:py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5">
          {/* Title + optional description */}
          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="text-foreground text-[1.02rem] leading-tight font-semibold tracking-[-0.022em]">
              Istanbul Tours &amp; Experiences
            </h1>
            <p className="text-muted-foreground hidden text-[0.72rem] leading-[1.45] text-pretty sm:block">
              Cruises, private yachts, sunset dinners, and city tours — compare and book in one
              catalog.
            </p>
          </div>

          {/* Trust badges */}
          <div className="tours-discovery-header__trust flex flex-wrap items-center gap-1.5">
            {TRUST_POINTS.map((label) => (
              <Badge
                key={label}
                variant="secondary"
                className="bg-background/80 rounded-full border-0 px-2.5 py-0.5 text-[0.6rem] tracking-[0.1em] uppercase shadow-none"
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
