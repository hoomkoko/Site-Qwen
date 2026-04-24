'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Map } from 'lucide-react';
import { TourSectionShell } from './TourSectionShell';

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

const INITIAL_VISIBLE = 3;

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
    <TourSectionShell id="itinerary" title={uiText('itinerary', 'Itinerary')}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(240px,0.86fr)] md:items-start">
        <div ref={itineraryRef} className="relative order-1 w-full pl-7">
          <div className="bg-muted absolute top-2 bottom-2 left-[9px] w-px" />
          {visibleSteps.map((step, i) => (
            <div
              key={i}
              data-itinerary-step
              className={`relative ${i < visibleSteps.length - 1 ? 'mb-6' : ''}`}
            >
              <span className="bg-background absolute top-1 -left-[27px] flex h-5 w-5 items-center justify-center rounded-full">
                <span className="bg-foreground h-2 w-2 shrink-0 rounded-full" />
              </span>
              <h4 className="text-foreground m-0 text-sm font-black">{step.title}</h4>
              {step.description && (
                <p className="text-muted-foreground mt-1.5 mb-0 text-sm leading-relaxed">
                  {step.description}
                </p>
              )}
              {(step.duration || step.label) && (
                <p className="text-muted-foreground/80 mt-1.5 mb-0 flex items-center gap-1.5 text-xs">
                  {step.duration && (
                    <>
                      <Clock size={11} /> {step.duration}
                    </>
                  )}
                  {step.duration && step.label && ' · '}
                  {step.label}
                </p>
              )}
            </div>
          ))}
          {hasMore && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="text-marine mt-6 flex items-center gap-1 text-sm font-medium transition-opacity hover:opacity-70"
            >
              {expanded ? (
                <>
                  {uiText('show_less', 'Show less')} <ChevronUp size={15} />
                </>
              ) : (
                <>
                  {uiText('show_more', 'More')} <ChevronDown size={15} />
                </>
              )}
            </button>
          )}
        </div>

        <div className="tour-itinerary-map-panel bg-muted relative order-2 flex h-[260px] flex-col overflow-hidden rounded-xl md:h-auto md:min-h-[320px]">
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
      </div>
    </TourSectionShell>
  );
}
