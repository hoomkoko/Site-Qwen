import { describe, expect, it } from 'vitest';

import { createEmptyOptionCard, createEmptyTourStudio } from '@/lib/super-admin-studio-data';

import { getTourStudioSectionCompletion } from './tour-studio-completion';

describe('tour-studio-completion', () => {
  it('marks the product flow ready when required guided sections are complete', () => {
    const studio = createEmptyTourStudio();
    studio.tour.title = 'Bosphorus Sunset Cruise';
    studio.status = 'active';
    studio.slug = 'bosphorus-sunset-cruise';
    studio.categoryId = 'cat-1';
    studio.destinationId = 'dest-1';
    studio.locationId = 'loc-1';
    studio.description = 'Cruise the Bosphorus at sunset with dinner and live commentary.';
    studio.highlights = ['Sunset sailing', 'Dinner on board', 'Live guide'];
    studio.includes = ['Dinner', 'Guide'];
    studio.heroImage = 'hero-image-id';
    studio.gallery = ['hero-image-id', 'gallery-2', 'gallery-3', 'gallery-4', 'gallery-5'];
    studio.itineraryStops = [
      { id: 'stop-1', title: 'Kabatas Pier', description: 'Boarding point' } as never,
    ];
    studio.options = [
      createEmptyOptionCard({
        id: 'option-1',
        title: 'Shared evening cruise',
        status: 'active',
        isDefault: true,
        state: 'ready',
        readinessScore: 84,
        price: 95,
        pricingType: 'PER_PERSON',
        scheduleSummary: 'Daily departures',
        meetingSummary: 'Kabatas Pier',
        cancellationSummary: 'Free cancellation until 24h before start',
        languageSummary: 'English, Turkish',
        timeSlots: ['19:00'],
      }),
    ];
    studio.meetingInfo = {
      meetingType: 'MEET_AT_POINT',
      pickupDetails: 'Meet at Kabatas Pier 15 minutes before departure.',
      meetingPoints: [
        {
          address: 'Kabatas Pier',
          instructions: 'Wait beside the ferry turnstiles.',
          lat: 41.0337,
          lng: 28.9921,
        },
      ],
    };
    studio.tourContent = {
      admin: {
        productLanguage: 'English',
      },
      taxonomy: {
        tags: ['Boat tours', 'Sunset'],
        audienceTags: ['Couples'],
        travelStyleTags: ['Scenic'],
      },
      media: {
        qualityNotes: 'Landscape hero images only.',
        copyrightConfirmed: true,
      },
      important: {
        whatToBring: ['Passport or ID'],
        notAllowed: ['Outside food'],
        knowBeforeYouGo: ['Arrive 15 minutes early'],
      },
    };

    expect(getTourStudioSectionCompletion(studio)).toEqual({
      'main-information': 'ready',
      locations: 'ready',
      itinerary: 'ready',
      keywords: 'ready',
      inclusions: 'ready',
      'extra-information': 'ready',
      photos: 'ready',
      options: 'ready',
    });
  });

  it('keeps the options section at watch when no sellable option exists yet', () => {
    const studio = createEmptyTourStudio();

    expect(getTourStudioSectionCompletion(studio).options).toBe('watch');
  });
});
