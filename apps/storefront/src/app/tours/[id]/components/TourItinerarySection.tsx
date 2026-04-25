'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Map, MapPin, Route } from 'lucide-react';
import { PDP_CONTENT_TEXT } from './pdpTypography';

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
    <section id="itinerary" className="tour-pdp-section tour-itinerary-section py-8">
      <h2 className="text-foreground m-0 mb-5 text-2xl leading-tight font-black">
        {uiText('itinerary', 'Itinerary')}
      </h2>
      <div className="grid gap-7 lg:grid-cols-[minmax(280px,0.78fr)_minmax(360px,1fr)] lg:items-start">
        <div ref={itineraryRef} className="tour-itinerary-timeline relative order-1 w-full min-w-0">
          <div className="tour-itinerary-rail" aria-hidden="true" />

          {visibleSteps.map((step, index) => {
            const isStart = index === 0;
            return (
              <div
                key={`${step.title}-${index}`}
                data-itinerary-step
                className={`tour-itinerary-step group relative ${
                  index < visibleSteps.length - 1 ? 'mb-8' : ''
                }`}
                style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
              >
                <span
                  className={[
                    'tour-itinerary-marker',
                    isStart ? 'tour-itinerary-marker--start' : 'tour-itinerary-marker--stop',
                  ].join(' ')}
                >
                  {isStart ? <Route size={22} strokeWidth={3} /> : <MapPin size={22} />}
                </span>
                <div className="tour-itinerary-copy">
                  <h3 className="tour-itinerary-title m-0 font-sans text-sm leading-relaxed font-semibold">
                    {isStart
                      ? uiText('starting_pickup_location', 'Starting/pickup location')
                      : step.title}
                  </h3>
                  <p className="tour-itinerary-meta m-0 mt-1 font-sans text-sm leading-relaxed font-normal">
                    {isStart
                      ? uiText('depends_on_selected_option', 'Depends on the selected option')
                      : step.description || [step.duration, step.label].filter(Boolean).join(' - ')}
                  </p>
                </div>
              </div>
            );
          })}

          {hasMore ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="tour-itinerary-toggle mt-1 inline-flex items-center gap-1 font-sans text-sm leading-relaxed font-semibold"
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
                  <p className={`m-0 ${PDP_CONTENT_TEXT}`}>Interactive Map</p>
                  <p className={`mt-1 mb-0 ${PDP_CONTENT_TEXT}`}>
                    Stops are plotted from the operator itinerary.
                  </p>
                </div>
              </div>
            )}
          </div>
          <div className={`mt-4 flex items-center gap-2 ${PDP_CONTENT_TEXT}`}>
            <MapPin size={24} className="text-marine" />
            {uiText('main_stop', 'Main stop')}
          </div>
        </div>
      </div>
    </section>
  );
}
