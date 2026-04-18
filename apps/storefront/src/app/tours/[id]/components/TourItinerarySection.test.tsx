import React, { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TourItinerarySection } from './TourItinerarySection';

const steps = [
  {
    title: 'Hotel Pickup',
    description: 'Pickup from hotel lobby.',
    duration: '30 min',
    label: 'Pin start',
    coords: [41.0, 29.0] as [number, number],
  },
];

describe('TourItinerarySection', () => {
  it('keeps the map visible while showing a fallback until it finishes loading', () => {
    const html = renderToStaticMarkup(
      <TourItinerarySection
        steps={steps}
        mapNode={<div>Map Content</div>}
        itineraryRef={createRef<HTMLDivElement>()}
        mapLoaded={false}
        uiText={(_, fallback) => fallback}
      />
    );

    expect(html).toContain('Map Content');
    expect(html).toContain('Interactive Map');
    expect(html).toContain('tour-itinerary-map-panel');
    expect(html).toContain('tour-itinerary-map-canvas min-h-0 flex-1');
    expect(html).toContain('style="width:100%;height:100%"');
    expect(html).toContain('relative order-2 w-full');
  });

  it('removes the fallback overlay after the map is loaded', () => {
    const html = renderToStaticMarkup(
      <TourItinerarySection
        steps={steps}
        mapNode={<div>Map Content</div>}
        itineraryRef={createRef<HTMLDivElement>()}
        mapLoaded
        uiText={(_, fallback) => fallback}
      />
    );

    expect(html).toContain('Map Content');
    expect(html).not.toContain('Interactive Map');
  });
});
