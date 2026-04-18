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
      <div className="flex flex-col gap-8 md:flex-row md:items-start">
        {/* Left: vertical timeline */}
        <div
          ref={itineraryRef}
          className="relative order-2 w-full pl-8 md:order-1 md:w-[45%] md:flex-shrink-0"
        >
          {/* Vertical connector line */}
          <div className="bg-border absolute top-2 bottom-2 left-[11px] w-0.5" />
          {visibleSteps.map((step, i) => (
            <div
              key={i}
              data-itinerary-step
              className={`relative ${i < visibleSteps.length - 1 ? 'mb-12' : ''}`}
            >
              {/* Dot */}
              <span className="border-marine bg-background absolute top-1 -left-[30px] flex h-6 w-6 items-center justify-center rounded-full border-2">
                <span className="bg-marine h-2 w-2 shrink-0 rounded-full" />
              </span>
              <h4 className="text-foreground m-0 text-lg font-bold">{step.title}</h4>
              {step.description && (
                <p className="text-muted-foreground mt-2 mb-0 text-sm">{step.description}</p>
              )}
              {(step.duration || step.label) && (
                <p className="text-muted-foreground/70 mt-1.5 mb-0 flex items-center gap-1.5 text-xs">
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

        {/* Right: map */}
        <div className="tour-itinerary-map-panel border-border bg-muted relative order-1 flex h-[300px] flex-col overflow-hidden rounded-2xl border md:order-2 md:h-auto md:min-h-[400px] md:flex-1">
          <div
            className="tour-itinerary-map-canvas min-h-0 flex-1"
            style={{ width: '100%', height: '100%' }}
          >
            {mapNode}
          </div>
          {!mapLoaded && (
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <div className="bg-background/90 max-w-[280px] rounded-2xl p-6 text-center shadow-[var(--shadow-card)] backdrop-blur-sm">
                <Map size={40} className="text-marine mx-auto mb-2" />
                <p className="text-foreground m-0 text-sm font-bold">Interactive Map</p>
                <p className="text-muted-foreground mt-1 mb-0 text-xs">
                  Book to see full live location tracking of our yacht route.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </TourSectionShell>
  );
}
