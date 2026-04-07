// No "use client" â€” this is a Server Component.
// Only HeroClient and RevealWrapper are client islands.

import type { HomePageData } from '../types';
import { averageRating, totalReviewCount, safeTranslate } from '../homeUtils';
import { sanitizeHtml } from '@/lib/security';
import { HeroClient } from './HeroClient';
import { HeroTrustStrip } from './HeroTrustStrip';
import { WhyBookSeaLand } from './WhyBookSeaLand';
import { BrowseByNeedSection } from './BrowseByNeedSection';
import { DestinationsRail } from './DestinationsRail';
import { BestSellersSection } from './BestSellersSection';
import { FinalCtaSection } from './FinalCtaSection';
import { SocialProofSection } from './SocialProofSection';
import { PremiumLandingBlocks } from './PremiumLandingBlocks';
import { RevealWrapper } from './RevealWrapper';

interface HomePageShellProps {
  data: HomePageData;
}

export function HomePageShell({ data }: HomePageShellProps) {
  const tours = data.tours ?? [];
  const socialStats = {
    avgRating: averageRating(tours),
    reviewsTotal: data.verifiedReviewCount || totalReviewCount(tours),
    experiencesTotal: data.totalTourCount ?? tours.length,
  };

  const heroHeading = sanitizeHtml(
    safeTranslate(data.heroTitle ?? '', 'hero_title', 'Experience the Magic of Turkiye')
  );

  return (
    <main className="bg-white">
      <HeroClient
        images={data.heroImages}
        tours={data.tours}
        destinations={data.destinations}
        categories={data.categories}
        heading={heroHeading}
      />

      <HeroTrustStrip avgRating={socialStats.avgRating} reviewsTotal={socialStats.reviewsTotal} />

      <RevealWrapper className="home-surface-white">
        <BestSellersSection tours={data.bestSellers} />
      </RevealWrapper>

      <RevealWrapper>
        <DestinationsRail destinations={data.destinations} />
      </RevealWrapper>

      <RevealWrapper className="home-surface-white">
        <BrowseByNeedSection />
      </RevealWrapper>

      <RevealWrapper>
        <PremiumLandingBlocks
          heroImages={data.heroImages}
          avgRating={socialStats.avgRating}
          reviewsTotal={socialStats.reviewsTotal}
        />
      </RevealWrapper>

      <RevealWrapper className="home-surface-white">
        <WhyBookSeaLand />
      </RevealWrapper>

      <RevealWrapper>
        <SocialProofSection
          avgRating={socialStats.avgRating}
          reviewsTotal={socialStats.reviewsTotal}
          experiencesTotal={socialStats.experiencesTotal}
          reviews={data.featuredReviews}
        />
      </RevealWrapper>

      <RevealWrapper className="home-surface-white">
        <FinalCtaSection />
      </RevealWrapper>
    </main>
  );
}
