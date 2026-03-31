'use client';

import React from 'react';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import '@/styles/home.css';
import type { HomePageData } from '../types';
import { safeTranslate } from '../homeUtils';
import { useHeroSlider } from '../hooks/useHeroSlider';
import { useHomepageData } from '../hooks/useHomepageData';
import { useHomepageSearch } from '../hooks/useHomepageSearch';
import { useFeaturedReviews } from '../hooks/useFeaturedReviews';
import { useResponsiveHomepageLayout } from '../hooks/useResponsiveHomepageLayout';
import { HeroDiscoverySection } from './HeroDiscoverySection';
import { QuickIntentChips } from './QuickIntentChips';
import { DestinationsRail } from './DestinationsRail';
import { CategoryShelf } from './CategoryShelf';
import { BestSellersSection } from './BestSellersSection';
import { TravelGuidesSection } from './TravelGuidesSection';
import { FaqSupportSection } from './FaqSupportSection';
import { TrustGuaranteeBand } from './TrustGuaranteeBand';
import { CuratedCollectionsSection } from './CuratedCollectionsSection';
import { TrustSocialProofSection } from './TrustSocialProofSection';

interface HomePageShellProps {
  data: HomePageData;
}

export function HomePageShell({ data }: HomePageShellProps) {
  const { t, lang } = useI18n();
  const { formatPrice } = useCurrency();

  const { heroImages, destinations, categories, posts, bestSellerTours, curatedCollections, socialStats } = useHomepageData(data);
  const featuredReviews = useFeaturedReviews(data.featuredReviews, lang);

  const slider = useHeroSlider(heroImages, 7000);
  const search = useHomepageSearch({ tours: data.tours, destinations });
  const responsive = useResponsiveHomepageLayout();

  const heroHeading = safeTranslate(
    t('hero_title'),
    'hero_title',
    'Find unforgettable experiences across Istanbul and Turkey'
  );
  const heroSubtitle = safeTranslate(
    t('hero_subtitle'),
    'hero_subtitle',
    'Search, compare, and book curated tours, cruises, and cultural activities in minutes.'
  );

  return (
    <main className={`home-page${responsive.isSmallMobile ? ' is-small-mobile' : ''}`}>
      {/* ① Hero — Inspire & Search */}
      <HeroDiscoverySection
        images={heroImages}
        currentSlide={slider.current}
        visibleIndexes={slider.visibleIndexes}
        query={search.query}
        open={search.open}
        activeIndex={search.activeIndex}
        suggestions={search.suggestions}
        setQuery={search.setQuery}
        setOpen={search.setOpen}
        setActiveIndex={search.setActiveIndex}
        onSubmitSearch={() => search.submitSearch()}
        onPickSuggestion={search.pickSuggestion}
        onInputKeyDown={search.onInputKeyDown}
        heading={heroHeading}
        subtitle={heroSubtitle}
        searchRef={search.searchRef}
      />

      {/* ② Category Shelf — Browse by Type */}
      <QuickIntentChips />
      <CategoryShelf categories={categories} />

      {/* ③ Destinations Rail — Browse by Place */}
      <DestinationsRail destinations={destinations} />

      {/* ④ Featured Experiences — Editorial Picks */}
      <BestSellersSection tours={bestSellerTours} formatPrice={formatPrice} />

      {/* ⑤ Curated Collections */}
      <CuratedCollectionsSection collections={curatedCollections} formatPrice={formatPrice} />

      {/* ⑥ Trust + Social Proof Stripe — Merged */}
      <TrustSocialProofSection
        avgRating={socialStats.avgRating}
        reviewsTotal={socialStats.reviewsTotal}
        experiencesTotal={socialStats.experiencesTotal}
        reviews={featuredReviews}
      />

      {/* ⑦ Travel Guides Teaser */}
      <TravelGuidesSection posts={posts} />

      {/* ⑧ FAQ + Support */}
      <FaqSupportSection />
    </main>
  );
}
