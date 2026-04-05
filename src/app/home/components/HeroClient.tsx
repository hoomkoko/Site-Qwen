'use client';

import { useHeroSlider } from '../hooks/useHeroSlider';
import { useHomepageSearch } from '../hooks/useHomepageSearch';
import { HeroDiscoverySection } from './HeroDiscoverySection';
import { useI18n } from '@/context/I18nContext';
import { sanitizeHtml } from '@/lib/security';
import type { HomeDestination, HomeTour } from '../types';

interface HeroClientProps {
  images: string[];
  tours: HomeTour[];
  destinations: HomeDestination[];
  heading: string;
}

export function HeroClient({ images, tours, destinations, heading }: HeroClientProps) {
  const slider = useHeroSlider(images, 7000);
  const search = useHomepageSearch({ tours, destinations });
  const { t } = useI18n();

  // Use client-side translation for hero heading so it responds to language changes
  const translatedHeading = sanitizeHtml(t('hero_title')) || heading;

  return (
    <HeroDiscoverySection
      images={images}
      currentSlide={slider.current}
      visibleIndexes={slider.visibleIndexes}
      heading={translatedHeading}
      query={search.query}
      setQuery={search.setQuery}
      onSubmitSearch={() => search.submitSearch()}
      onInputKeyDown={search.onInputKeyDown}
      searchRef={search.searchRef}
      open={search.open}
      setOpen={search.setOpen}
      suggestions={search.suggestions}
      activeIndex={search.activeIndex}
      setActiveIndex={search.setActiveIndex}
      onPick={search.pickSuggestion}
    />
  );
}
