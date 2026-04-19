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
import { RevealWrapper } from './RevealWrapper';

interface HomePageShellProps {
  data: HomePageData;
  previewMeta?: {
    state: 'draft' | 'live';
    device?: 'desktop' | 'tablet' | 'mobile';
    locale?: 'default' | 'en-GB' | 'tr-TR';
  };
}

export function HomePageShell({ data, previewMeta }: HomePageShellProps) {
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
    <main className="home-page">
      {previewMeta ? (
        <section className="border-b border-[#d8dde2] bg-[#0d2a3d] text-white">
          <div className="container flex flex-wrap items-center justify-between gap-3 px-8 py-3 max-[480px]:px-4 max-md:px-5">
            <div className="min-w-0">
              <p className="m-0 text-[0.68rem] font-bold tracking-[0.12em] text-white/70 uppercase">
                SeaLand Staff Preview
              </p>
              <p className="mt-1 mb-0 text-sm font-semibold text-white">
                {previewMeta.state === 'draft' ? 'Draft homepage preview' : 'Live homepage preview'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
              <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1.5">
                {previewMeta.device ?? 'desktop'}
              </span>
              <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1.5">
                {previewMeta.locale ?? 'default'}
              </span>
            </div>
          </div>
        </section>
      ) : null}

      <HeroClient
        images={data.heroImages}
        mediaMode={data.heroMediaMode}
        videoUrl={data.heroVideoUrl}
        tours={data.tours}
        destinations={data.destinations}
        categories={data.categories}
        heading={heroHeading}
      />

      <HeroTrustStrip avgRating={socialStats.avgRating} reviewsTotal={socialStats.reviewsTotal} />

      <RevealWrapper className="home-surface-white">
        <BestSellersSection tours={data.bestSellers} />
      </RevealWrapper>

      <RevealWrapper className="home-surface-sand">
        <DestinationsRail destinations={data.destinations} />
      </RevealWrapper>

      <RevealWrapper className="home-surface-white">
        <BrowseByNeedSection />
      </RevealWrapper>

      <RevealWrapper className="home-surface-white">
        <WhyBookSeaLand />
      </RevealWrapper>

      <RevealWrapper className="home-surface-navy">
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
