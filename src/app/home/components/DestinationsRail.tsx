'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { useScrollableRail } from '../hooks/useScrollableRail';
import type { HomeDestination } from '../types';
import { DestinationCard } from './DestinationCard';

interface DestinationsRailProps {
  destinations: HomeDestination[];
}

export function DestinationsRail({ destinations }: DestinationsRailProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const { scrollPrev, scrollNext } = useScrollableRail(railRef, 320);

  if (!destinations.length) return null;

  return (
    <section className="home-destinations" aria-label="Top destinations">
      <div className="container">
        <div className="home-section-head home-section-head--with-actions">
          <div>
            <span className="home-badge">Explore</span>
            <h2>Top Destinations</h2>
          </div>
          <div className="home-rail-controls" aria-label="Destination rail controls">
            <button type="button" aria-label="Previous destinations" onClick={() => scrollPrev('.home-destination-card')}>
              <ChevronLeft size={18} />
            </button>
            <button type="button" aria-label="Next destinations" onClick={() => scrollNext('.home-destination-card')}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="home-rail home-rail--snap" ref={railRef}>
          {destinations.map((destination) => (
            <DestinationCard key={destination.id} destination={destination} />
          ))}
        </div>
      </div>
    </section>
  );
}
