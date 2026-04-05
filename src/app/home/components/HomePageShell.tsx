// No "use client" — this is a Server Component.
// Only HeroClient and RevealWrapper are client islands.

import type { HomePageData } from '../types';
import { averageRating, totalReviewCount, safeTranslate } from '../homeUtils';
import { sanitizeHtml } from '@/lib/security';
import { HeroClient } from './HeroClient';
import { WhyBookSeaLand } from './WhyBookSeaLand';
import { DestinationsRail } from './DestinationsRail';
import { BestSellersSection } from './BestSellersSection';
import { SocialProofSection } from './SocialProofSection';
import { PremiumLandingBlocks } from './PremiumLandingBlocks';
import { RevealWrapper } from './RevealWrapper';

interface HomePageShellProps {
  data: HomePageData;
}

export function HomePageShell({ data }: HomePageShellProps) {
  // Compute social stats on the server — no hook needed
  const tours = data.tours ?? [];
  const socialStats = {
    avgRating: averageRating(tours),
    reviewsTotal: data.verifiedReviewCount || totalReviewCount(tours),
    experiencesTotal: data.totalTourCount ?? tours.length,
  };

  // Sanitize admin-editable hero heading to prevent XSS
  const heroHeading = sanitizeHtml(
    safeTranslate(
      data.heroTitle ?? '',
      'hero_title',
      'Find unforgettable experiences across Istanbul and Turkey'
    )
  );

  return (
    <main className="bg-white">
      {/* 1. Hero — client island (slider + search state) */}
      <HeroClient
        images={data.heroImages}
        tours={data.tours}
        destinations={data.destinations}
        heading={heroHeading}
      />

      {/* 2. Why Book — white surface, server-rendered */}
      <RevealWrapper className="home-surface-white">
        <WhyBookSeaLand />
      </RevealWrapper>

      {/* 3. Destinations Rail — sand surface, server-rendered */}
      <RevealWrapper>
        <DestinationsRail destinations={data.destinations} />
      </RevealWrapper>

      {/* 4. Best Sellers — white surface, client (wishlist + currency) */}
      <RevealWrapper className="home-surface-white">
        <BestSellersSection tours={data.bestSellers} />
      </RevealWrapper>

      {/* 5. Premium Blocks — neutral surface */}
      <RevealWrapper>
        <PremiumLandingBlocks
          heroImages={data.heroImages}
          avgRating={socialStats.avgRating}
          reviewsTotal={socialStats.reviewsTotal}
        />
      </RevealWrapper>

      {/* 6. Social Proof — brand navy, server-rendered */}
      <RevealWrapper>
        <SocialProofSection
          avgRating={socialStats.avgRating}
          reviewsTotal={socialStats.reviewsTotal}
          experiencesTotal={socialStats.experiencesTotal}
          reviews={data.featuredReviews}
        />
      </RevealWrapper>
    </main>
  );
}
