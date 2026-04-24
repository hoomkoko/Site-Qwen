'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Map, MapPin, Route } from 'lucide-react';

interface ItineraryStep {
  title: string;
  description: string;
  duration: string;
  label: string;
  coords?: [number, number] | null;
}

interface TourItinerarySectionProps {
  steps: ItineraryStep[];
  mapNode: React.ReactNode;
  itineraryRef: React.RefObject<HTMLDivElement | null>;
  mapLoaded: boolean;
  uiText: (key: string, fallback: string) => string;
}

const INITIAL_VISIBLE = 6;

export function TourItinerarySection({
  steps,
  mapNode,
  itineraryRef,
  mapLoaded,
  uiText,
}: TourItinerarySectionProps) {
  const [expanded, setExpanded] = useState(false);

  if (!steps.length) return null;

  const visibleSteps = expanded ? steps : steps.slice(0, INITIAL_VISIBLE);
  const hasMore = steps.length > INITIAL_VISIBLE;

  return (
    <section id="itinerary" className="tour-pdp-section py-8">
      <h2 className="text-foreground m-0 mb-5 text-2xl leading-tight font-black">
        {uiText('itinerary', 'Itinerary')}
      </h2>
      <div className="grid gap-7 lg:grid-cols-[minmax(260px,0.72fr)_minmax(360px,1fr)] lg:items-start">
        <div ref={itineraryRef} className="relative order-1 w-full min-w-0 pl-16">
          <div className="absolute top-6 bottom-8 left-[24px] w-2 rounded-full bg-[#ff5a3d]" />
          <div className="absolute bottom-0 left-[24px] h-14 w-2 bg-gradient-to-b from-[#ff5a3d]/70 to-transparent" />

          {visibleSteps.map((step, index) => {
            const isStart = index === 0;
            return (
              <div
                key={`${step.title}-${index}`}
                data-itinerary-step
                className={`relative ${index < visibleSteps.length - 1 ? 'mb-8' : ''}`}
              >
                <span
                  className={[
                    'absolute top-0 -left-[58px] z-10 flex h-11 w-11 items-center justify-center rounded-full border-4 border-white shadow-[0_8px_18px_rgba(15,35,55,0.18)]',
                    isStart ? 'bg-[#ff5a3d] text-white' : 'bg-marine text-white',
                  ].join(' ')}
                >
                  {isStart ? <Route size={22} strokeWidth={3} /> : <MapPin size={22} />}
                </span>
                <h3 className="text-foreground m-0 text-lg leading-snug font-black">
                  {isStart
                    ? uiText('starting_pickup_location', 'Starting/pickup location')
                    : step.title}
                </h3>
                <p className="text-foreground/90 m-0 mt-1 text-base leading-relaxed font-semibold">
                  {isStart
                    ? uiText('depends_on_selected_option', 'Depends on the selected option')
                    : step.description || [step.duration, step.label].filter(Boolean).join(' - ')}
                </p>
              </div>
            );
          })}

          {hasMore ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="text-foreground mt-1 inline-flex items-center gap-1 border-b-2 border-current text-base font-black transition-opacity hover:opacity-70"
            >
              {expanded ? (
                <>
                  {uiText('show_less', 'See less')} <ChevronUp size={16} />
                </>
              ) : (
                <>
                  {uiText('view_full_itinerary', 'View full itinerary')} <ChevronDown size={16} />
                </>
              )}
            </button>
          ) : null}
        </div>

        <div className="order-2">
          <div className="tour-itinerary-map-panel bg-muted relative flex h-[320px] flex-col overflow-hidden rounded-lg md:h-[420px]">
            <div
              className="tour-itinerary-map-canvas min-h-0 flex-1"
              style={{ width: '100%', height: '100%' }}
            >
              {mapNode}
            </div>
            {!mapLoaded && (
              <div className="absolute inset-0 z-10 flex items-center justify-center">
                <div className="bg-background/90 max-w-[260px] rounded-xl p-4 text-center shadow-[var(--shadow-card)] backdrop-blur-sm">
                  <Map size={40} className="text-marine mx-auto mb-2" />
                  <p className="text-foreground m-0 text-sm font-bold">Interactive Map</p>
                  <p className="text-muted-foreground mt-1 mb-0 text-xs">
                    Stops are plotted from the operator itinerary.
                  </p>
                </div>
              </div>
            )}
          </div>
          <div className="text-muted-foreground mt-4 flex items-center gap-2 text-base font-semibold">
            <MapPin size={24} className="text-marine" />
            {uiText('main_stop', 'Main stop')}
          </div>
        </div>
      </div>
    </section>
  );
}
