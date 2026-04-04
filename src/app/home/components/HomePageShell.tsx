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
import { useScrollReveal } from '../hooks/useScrollReveal';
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

  // Scroll-reveal refs — one per section
  const whyRef = useScrollReveal<HTMLDivElement>();
  const destinationsRef = useScrollReveal<HTMLDivElement>();
  const bestSellersRef = useScrollReveal<HTMLDivElement>();
  const premiumRef = useScrollReveal<HTMLDivElement>();
  const socialRef = useScrollReveal<HTMLDivElement>();

  void responsive; // used by sub-components via context

  const heroHeading = safeTranslate(
    t('hero_title'),
    'hero_title',
    'Find unforgettable experiences across Istanbul and Turkey'
  );

  return (
    <main className="bg-white">
      {/* 1. Hero — dark gradient (own styles) */}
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

      {/* 2. Why Book — white surface */}
      <div ref={whyRef} className="reveal home-surface-white">
        <WhyBookSeaLand />
      </div>

      {/* 3. Destinations Rail — sand surface */}
      <div ref={destinationsRef} className="reveal">
        <DestinationsRail destinations={destinations} />
      </div>

      {/* 4. Best Sellers — white surface */}
      <div ref={bestSellersRef} className="reveal home-surface-white">
        <BestSellersSection tours={bestSellerTours} formatPrice={formatPrice} />
      </div>

      {/* 5. Premium Blocks — white/neutral (own styles) */}
      <div ref={premiumRef} className="reveal">
        <PremiumLandingBlocks
          heroImages={heroImages}
          avgRating={socialStats.avgRating}
          reviewsTotal={socialStats.reviewsTotal}
        />
      </div>

      {/* 6. Social Proof — brand navy surface */}
      <div ref={socialRef} className="reveal">
        <SocialProofSection
          avgRating={socialStats.avgRating}
          reviewsTotal={socialStats.reviewsTotal}
          experiencesTotal={socialStats.experiencesTotal}
          reviews={featuredReviews}
        />
      </div>
    </main>
  );
}
