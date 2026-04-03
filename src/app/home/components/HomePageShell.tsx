'use client';

import React from 'react';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import type { HomePageData } from '../types';
import { safeTranslate } from '../homeUtils';
import { useHeroSlider } from '../hooks/useHeroSlider';
import { useHomepageData } from '../hooks/useHomepageData';
import { useHomepageSearch } from '../hooks/useHomepageSearch';
import { useFeaturedReviews } from '../hooks/useFeaturedReviews';
import { useResponsiveHomepageLayout } from '../hooks/useResponsiveHomepageLayout';
import { HeroDiscoverySection } from './HeroDiscoverySection';
import { DestinationsRail } from './DestinationsRail';
import { BestSellersSection } from './BestSellersSection';
import { SocialProofSection } from './SocialProofSection';
import { WhyBookSeaLand } from './WhyBookSeaLand';
import { PremiumLandingBlocks } from './PremiumLandingBlocks';

interface HomePageShellProps {
  data: HomePageData;
}

export function HomePageShell({ data }: HomePageShellProps) {
  const { t, lang } = useI18n();
  const { formatPrice } = useCurrency();

  const { heroImages, destinations, bestSellerTours, socialStats } = useHomepageData(data);
  const featuredReviews = useFeaturedReviews(data.featuredReviews, lang);

  const slider = useHeroSlider(heroImages, 7000);
  const search = useHomepageSearch({ tours: data.tours, destinations });
  const responsive = useResponsiveHomepageLayout();

  const heroHeading = safeTranslate(
    t('hero_title'),
    'hero_title',
    'Find unforgettable experiences across Istanbul and Turkey'
  );

  return (
    <main
      className={`bg-gray-50 bg-[radial-gradient(1200px_420px_at_15%_-10%,rgba(48,156,199,0.14),transparent_60%),radial-gradient(900px_360px_at_85%_10%,rgba(232,115,74,0.1),transparent_62%)]`}
    >
      <HeroDiscoverySection
        images={heroImages}
        currentSlide={slider.current}
        visibleIndexes={slider.visibleIndexes}
        query={search.query}
        setQuery={search.setQuery}
        onSubmitSearch={() => search.submitSearch()}
        onInputKeyDown={search.onInputKeyDown}
        heading={heroHeading}
        searchRef={search.searchRef}
        open={search.open}
        setOpen={search.setOpen}
        suggestions={search.suggestions}
        activeIndex={search.activeIndex}
        setActiveIndex={search.setActiveIndex}
        onPick={search.pickSuggestion}
      />

      <PremiumLandingBlocks
        heroImages={heroImages}
        avgRating={socialStats.avgRating}
        reviewsTotal={socialStats.reviewsTotal}
        featuredReviews={featuredReviews}
      />
      <DestinationsRail destinations={destinations} />
      <BestSellersSection tours={bestSellerTours} formatPrice={formatPrice} />
      <WhyBookSeaLand />
      <SocialProofSection
        avgRating={socialStats.avgRating}
        reviewsTotal={socialStats.reviewsTotal}
        experiencesTotal={socialStats.experiencesTotal}
        reviews={featuredReviews}
      />
    </main>
  );
}
