import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('TourDetailClient PDP editorial order', () => {
  it('keeps the required post-gallery content sections in order', () => {
    const source = fs.readFileSync(new URL('./TourDetailClient.tsx', import.meta.url), 'utf8');
    const markers = [
      '<TourShortDescriptionSection',
      '<TourValueSummary',
      '<TourItinerarySection',
      '<TourHighlightsSection',
      '<TourDescriptionSection',
      '<TourIncludesExcludesSection',
      '<TourMeetingSection',
      '<TourImportantInfoSection',
      'id="faqs"',
      '<TourSimilarExperiencesSection',
      '<TourReviewsSection',
    ];

    const positions = markers.map((marker) => source.indexOf(marker));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((left, right) => left - right)).toEqual(positions);
  });
});
