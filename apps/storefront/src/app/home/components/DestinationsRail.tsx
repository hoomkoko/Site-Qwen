'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { useScrollableRail } from '../hooks/useScrollableRail';
import { useI18n } from '@/context/I18nContext';
import type { HomeDestination } from '../types';
import { DestinationCard } from './DestinationCard';

interface DestinationsRailProps {
  destinations: HomeDestination[];
}

export function DestinationsRail({ destinations }: DestinationsRailProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const { scrollPrev, scrollNext } = useScrollableRail(railRef, 320);
  const { t } = useI18n();

  if (!destinations.length) return null;

  return (
    <section
      className="home-section home-section--destinations home-surface-sand py-(--section-py)"
      aria-label={t('destinations_title')}
    >
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <div className="home-section__header mb-8 flex items-end justify-between gap-4">
          <div>
            <span className="home-eyebrow bg-teal-wash text-marine inline-flex items-center rounded-full px-3 py-1 font-sans text-[0.7rem] font-bold tracking-[0.06em] uppercase">
              {t('destinations_badge')}
            </span>
            <h2 className="home-section__title mt-2 mb-0 text-[clamp(1.45rem,2.9vw,2.35rem)]">
              {t('destinations_title')}
            </h2>
          </div>
          <div
            className="home-destination-rail__controls inline-flex gap-2"
            aria-label="Destination rail controls"
          >
            <button
              type="button"
              aria-label="Previous destinations"
              onClick={() => scrollPrev('a')}
              className="home-destination-rail__control text-navy hover:bg-teal-wash hover:border-teal inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Next destinations"
              onClick={() => scrollNext('a')}
              className="home-destination-rail__control text-navy hover:bg-teal-wash hover:border-teal inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          className="home-destination-rail grid snap-x snap-mandatory auto-cols-[minmax(300px,320px)] grid-flow-col gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          ref={railRef}
        >
          {destinations.map((destination) => (
            <DestinationCard key={destination.id} destination={destination} />
          ))}
        </div>
      </div>
    </section>
  );
}
