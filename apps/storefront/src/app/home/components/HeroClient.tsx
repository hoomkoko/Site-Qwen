'use client';

import { useHeroSlider } from '../hooks/useHeroSlider';
import { useHomepageSearch } from '../hooks/useHomepageSearch';
import { HeroDiscoverySection } from './HeroDiscoverySection';
import { useI18n } from '@/context/I18nContext';
import { sanitizeHtml } from '@/lib/security';
import type { HomeCategory, HomeDestination, HomeTour } from '../types';

interface HeroClientProps {
  images: string[];
  mediaMode?: 'category' | 'custom' | 'video';
  videoUrl?: string;
  tours: HomeTour[];
  destinations: HomeDestination[];
  categories: HomeCategory[];
  heading: string;
}

export function HeroClient({
  images,
  mediaMode,
  videoUrl,
  tours,
  destinations,
  categories,
  heading,
}: HeroClientProps) {
  const slider = useHeroSlider(images, 7000);
  const search = useHomepageSearch({ tours, destinations, categories });
  const { t } = useI18n();

  const translatedHeading = heading.trim().length > 0 ? heading : sanitizeHtml(t('hero_title'));

  return (
    <HeroDiscoverySection
      images={images}
      mediaMode={mediaMode}
      videoUrl={videoUrl}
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
      suggestionGroups={search.suggestionGroups}
      showEmptyState={search.showEmptyState}
      topSearchSuggestions={search.topSearchSuggestions}
      activeIndex={search.activeIndex}
      setActiveIndex={search.setActiveIndex}
      onPick={search.pickSuggestion}
    />
  );
}
