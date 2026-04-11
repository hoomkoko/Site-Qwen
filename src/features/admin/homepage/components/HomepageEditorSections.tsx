'use client';

import { useMemo, useState } from 'react';
import type { FieldErrors } from 'react-hook-form';
import { ArrowDown, ArrowUp, Monitor, Smartphone } from 'lucide-react';
import { getEmbedUrl } from '@/app/tours/tourUtils';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminFormSection,
  AdminMediaCollectionField,
  AdminValidationSummary,
} from '@/features/admin/shared/components';
import type {
  HomepageReadinessSection,
  HomepageReadinessState,
} from '@/features/admin/homepage/lib/homepage-readiness';
import type { HomepageDraft } from '@/features/admin/homepage/components/homepage-editor-types';

function getReadinessBadgeClassName(status: HomepageReadinessState) {
  switch (status) {
    case 'ready':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'warning':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    default:
      return 'border-red-200 bg-red-50 text-red-700';
  }
}

function getNamedEntityName(
  value: { name?: string | null } | string | null | undefined,
  fallback: string
) {
  return typeof value === 'object' && value ? value.name || fallback : fallback;
}

function EmptyRankingState({ copy }: { copy: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
      {copy}
    </div>
  );
}

function isDirectVideoAsset(url: string) {
  return /\.(mp4|webm|ogg)(?:$|[?#])/i.test(url);
}

function getHeroPreviewEmbedUrl(url: string) {
  const embedUrl = getEmbedUrl(url);

  try {
    const parsed = new URL(embedUrl);

    if (parsed.hostname.includes('youtube.com')) {
      const videoId = parsed.pathname.split('/').filter(Boolean).at(-1);
      parsed.searchParams.set('autoplay', '1');
      parsed.searchParams.set('mute', '1');
      parsed.searchParams.set('controls', '0');
      parsed.searchParams.set('loop', '1');
      parsed.searchParams.set('playsinline', '1');

      if (videoId) {
        parsed.searchParams.set('playlist', videoId);
      }
    }

    return parsed.toString();
  } catch {
    return embedUrl;
  }
}

type TourLike = {
  id: string;
  title: string;
  category?: { name?: string | null } | string | null;
  location?: { name?: string | null } | string | null;
  status?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
};

type ReviewLike = {
  id: string;
  user?: { name?: string | null } | null;
  rating?: number | null;
  overallRating?: number | null;
  verified?: boolean | null;
  sourceLabel?: string | null;
  tour?: { title?: string | null } | null;
  comment?: string | null;
  content?: string | null;
};

type DestinationLike = {
  id: string;
  name: string;
  tourCount?: string | number | null;
  langKey?: string | null;
};

export interface HomepageEditorSectionsProps {
  activeTab?: string;
  allReviews: ReviewLike[];
  allTours: TourLike[];
  draft: HomepageDraft;
  formErrors: FieldErrors<HomepageDraft>;
  onMoveDestination: (destinationId: string, direction: -1 | 1) => void;
  onMoveFeaturedReview: (reviewId: string, direction: -1 | 1) => void;
  onMoveFeaturedTour: (tourId: string, direction: -1 | 1) => void;
  orderedDestinations: DestinationLike[];
  orderedFeaturedReviews: ReviewLike[];
  orderedFeaturedTours: TourLike[];
  readiness: {
    status: HomepageReadinessState;
    blockers: string[];
    warnings: string[];
    sections: HomepageReadinessSection[];
  };
  setHeroImageMode: (mode: 'category' | 'custom' | 'video') => void;
  toggleDestinationVisibility: (destinationId: string) => void;
  toggleFeaturedReview: (reviewId: string, checked: boolean) => void;
  toggleFeaturedTour: (tourId: string, checked: boolean) => void;
  updateDraftState: (updater: (current: HomepageDraft) => HomepageDraft) => void;
}

export function HomepageEditorSections({
  activeTab,
  allReviews,
  allTours,
  draft,
  formErrors,
  onMoveDestination,
  onMoveFeaturedReview,
  onMoveFeaturedTour,
  orderedDestinations,
  orderedFeaturedReviews,
  orderedFeaturedTours,
  readiness,
  setHeroImageMode,
  toggleDestinationVisibility,
  toggleFeaturedReview,
  toggleFeaturedTour,
  updateDraftState,
}: HomepageEditorSectionsProps) {
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const heroSection = useMemo(
    () => readiness.sections.find((section) => section.key === 'hero'),
    [readiness.sections]
  );
  const seoSection = useMemo(
    () => readiness.sections.find((section) => section.key === 'seo'),
    [readiness.sections]
  );
  const toursSection = useMemo(
    () => readiness.sections.find((section) => section.key === 'featured-tours'),
    [readiness.sections]
  );
  const reviewsSection = useMemo(
    () => readiness.sections.find((section) => section.key === 'social-proof'),
    [readiness.sections]
  );
  const destinationsSection = useMemo(
    () => readiness.sections.find((section) => section.key === 'destinations'),
    [readiness.sections]
  );
  const heroPreviewImage =
    draft.hero.imageMode === 'custom' || draft.hero.imageMode === 'video'
      ? (draft.hero.imageUrls.find((value) => value.trim().length > 0) ?? null)
      : null;
  const heroVideoValue = draft.hero.videoUrl?.trim() || '';
  const heroPreviewVideoUrl =
    draft.hero.imageMode === 'video' && heroVideoValue.length > 0 ? heroVideoValue : null;
  const heroPreviewUsesDirectVideo = heroPreviewVideoUrl
    ? isDirectVideoAsset(heroPreviewVideoUrl)
    : false;

  return (
    <>
      <TabsContent value="hero" className={activeTab && activeTab !== 'hero' ? 'hidden' : 'mt-0'}>
        <AdminFormSection
          surface="plain"
          title="Hero editor"
          description="Write the opening message, choose the media strategy, and preview the first fold before you publish."
          actions={
            heroSection ? (
              <Badge className={getReadinessBadgeClassName(heroSection.status)} variant="outline">
                {heroSection.status}
              </Badge>
            ) : null
          }
        >
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.12fr)_22rem]">
            <div className="space-y-5">
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-2 lg:col-span-2">
                  <Label htmlFor="hero-title">Hero title</Label>
                  <Input
                    id="hero-title"
                    value={draft.hero.title}
                    onChange={(event) =>
                      updateDraftState((current) => ({
                        ...current,
                        hero: { ...current.hero, title: event.target.value },
                      }))
                    }
                    placeholder="Luxury yacht tours in Istanbul"
                  />
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <Label htmlFor="hero-subtitle">Hero subtitle</Label>
                  <Textarea
                    id="hero-subtitle"
                    value={draft.hero.subtitle}
                    onChange={(event) =>
                      updateDraftState((current) => ({
                        ...current,
                        hero: { ...current.hero, subtitle: event.target.value },
                      }))
                    }
                    placeholder="Guide guests from skyline sunsets to private charters with one calm homepage story."
                  />
                </div>
                <div className="space-y-3">
                  <Label>Hero media source</Label>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={draft.hero.imageMode === 'category' ? 'default' : 'outline'}
                      onClick={() => setHeroImageMode('category')}
                    >
                      Auto by category
                    </Button>
                    <Button
                      variant={draft.hero.imageMode === 'custom' ? 'default' : 'outline'}
                      onClick={() => setHeroImageMode('custom')}
                    >
                      Curated gallery
                    </Button>
                    <Button
                      variant={draft.hero.imageMode === 'video' ? 'default' : 'outline'}
                      onClick={() => setHeroImageMode('video')}
                    >
                      Video background
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hero-category">Gallery category</Label>
                  <Input
                    id="hero-category"
                    value={draft.hero.galleryCategory}
                    onChange={(event) =>
                      updateDraftState((current) => ({
                        ...current,
                        hero: { ...current.hero, galleryCategory: event.target.value },
                      }))
                    }
                    disabled={draft.hero.imageMode !== 'category'}
                    placeholder="bosphorus-sunset"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-4">
                  <p className="text-sm font-semibold text-slate-900">Hero video</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Use a direct MP4, WebM, or Ogg file when you want motion in the first fold. You
                    can also paste a YouTube URL for embed playback.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hero-video-url">Video URL</Label>
                  <Input
                    id="hero-video-url"
                    value={draft.hero.videoUrl || ''}
                    onChange={(event) =>
                      updateDraftState((current) => ({
                        ...current,
                        hero: { ...current.hero, videoUrl: event.target.value },
                      }))
                    }
                    disabled={draft.hero.imageMode !== 'video'}
                    placeholder="https://cdn.sealand.com/home/hero.mp4"
                  />
                  <p className="text-xs text-slate-500">
                    Direct video files work best for a full-bleed hero background.
                  </p>
                </div>
              </div>

              {(heroSection?.blockers.length || heroSection?.warnings.length) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-4">
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                    Hero checks
                  </p>
                  <ul className="mt-3 space-y-2">
                    {[...(heroSection?.blockers ?? []), ...(heroSection?.warnings ?? [])].map(
                      (issue) => (
                        <li key={issue} className="text-sm text-slate-600">
                          - {issue}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-4">
                  <p className="text-sm font-semibold text-slate-900">Curated hero media</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Select and reorder the images used when the homepage needs a specific editorial
                    sequence, or add a poster image for video mode.
                  </p>
                </div>
                <AdminMediaCollectionField
                  label="Custom hero media"
                  value={draft.hero.imageUrls}
                  onChange={(imageUrls) =>
                    updateDraftState((current) => ({
                      ...current,
                      hero: { ...current.hero, imageUrls },
                    }))
                  }
                  helperText={
                    draft.hero.imageMode === 'video'
                      ? 'Optional: the first image becomes the poster and fallback frame for the video hero.'
                      : 'The first image becomes the default preview anchor.'
                  }
                  pickerTitle="Choose homepage hero media"
                  pickerDescription="Select and reorder the images that should appear in the homepage hero."
                  disabled={draft.hero.imageMode === 'category'}
                  showUrlFallback={false}
                />
              </div>
            </div>

            <aside className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Live hero preview</p>
                  <p className="text-xs text-slate-500">Check desktop and mobile balance.</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon-sm"
                    variant={previewDevice === 'desktop' ? 'default' : 'outline'}
                    onClick={() => setPreviewDevice('desktop')}
                    aria-label="Desktop preview"
                  >
                    <Monitor />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant={previewDevice === 'mobile' ? 'default' : 'outline'}
                    onClick={() => setPreviewDevice('mobile')}
                    aria-label="Mobile preview"
                  >
                    <Smartphone />
                  </Button>
                </div>
              </div>

              <div
                className={`mt-4 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-950 ${
                  previewDevice === 'mobile' ? 'mx-auto max-w-[220px]' : ''
                }`}
              >
                <div
                  className={`relative ${previewDevice === 'mobile' ? 'min-h-[420px]' : 'min-h-[320px]'}`}
                  style={
                    heroPreviewImage
                      ? {
                          backgroundImage: `linear-gradient(180deg, rgba(15,23,42,0.12), rgba(15,23,42,0.74)), url(${heroPreviewImage})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : {
                          background:
                            'linear-gradient(180deg, rgba(15,23,42,0.08), rgba(15,23,42,0.82)), linear-gradient(135deg, #12344a, #0d719a 60%, #081722)',
                        }
                  }
                >
                  {heroPreviewVideoUrl ? (
                    heroPreviewUsesDirectVideo ? (
                      <video
                        className="absolute inset-0 h-full w-full object-cover"
                        src={heroPreviewVideoUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                        poster={heroPreviewImage ?? undefined}
                      />
                    ) : (
                      <iframe
                        src={getHeroPreviewEmbedUrl(heroPreviewVideoUrl)}
                        title="Homepage hero video preview"
                        className="absolute inset-0 h-full w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-b from-[rgba(15,23,42,0.12)] via-transparent to-[rgba(15,23,42,0.74)]" />
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-4 text-white/70">
                    <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">
                      Sealand
                    </span>
                    <span className="text-[11px]">{previewDevice}</span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 space-y-3 px-5 py-5 text-white">
                    <Badge variant="outline" className="border-white/20 bg-white/10 text-white">
                      {draft.hero.imageMode === 'custom'
                        ? 'Curated hero'
                        : draft.hero.imageMode === 'video'
                          ? 'Video hero'
                          : 'Auto category hero'}
                    </Badge>
                    <div className="space-y-2">
                      <h3 className="text-2xl leading-tight font-semibold tracking-tight">
                        {draft.hero.title.trim() || 'Hero title'}
                      </h3>
                      <p className="max-w-[28ch] text-sm leading-6 text-white/78">
                        {draft.hero.subtitle.trim() ||
                          'Write a focused subtitle so the hero communicates the experience immediately.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Media source</span>
                  <span className="font-medium text-slate-900">
                    {draft.hero.imageMode === 'custom'
                      ? 'Curated images'
                      : draft.hero.imageMode === 'video'
                        ? 'Video background'
                        : 'Gallery category'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Images ready</span>
                  <span className="font-medium text-slate-900">
                    {draft.hero.imageUrls.filter((value) => value.trim()).length}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Category</span>
                  <span className="font-medium text-slate-900">
                    {draft.hero.imageMode === 'category'
                      ? draft.hero.galleryCategory.trim() || 'Not set'
                      : 'Not used'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Video URL</span>
                  <span className="max-w-[12rem] truncate font-medium text-slate-900">
                    {draft.hero.videoUrl?.trim() || 'Not set'}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </AdminFormSection>
      </TabsContent>

      <TabsContent value="seo" className={activeTab && activeTab !== 'seo' ? 'hidden' : 'mt-0'}>
        <AdminFormSection
          surface="plain"
          title="SEO and preview"
          description="Keep search metadata tight and decide whether preview links should open the draft or live homepage."
          actions={
            seoSection ? (
              <Badge className={getReadinessBadgeClassName(seoSection.status)} variant="outline">
                {seoSection.status}
              </Badge>
            ) : null
          }
        >
          <AdminValidationSummary
            errors={formErrors}
            title="Fix these homepage fields before saving or publishing."
          />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_20rem]">
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="hero-meta-title">Meta title</Label>
                <Input
                  id="hero-meta-title"
                  value={draft.hero.metaTitle || ''}
                  onChange={(event) =>
                    updateDraftState((current) => ({
                      ...current,
                      hero: { ...current.hero, metaTitle: event.target.value },
                    }))
                  }
                  placeholder="Homepage SEO title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hero-meta-description">Meta description</Label>
                <Textarea
                  id="hero-meta-description"
                  value={draft.hero.metaDescription || ''}
                  onChange={(event) =>
                    updateDraftState((current) => ({
                      ...current,
                      hero: { ...current.hero, metaDescription: event.target.value },
                    }))
                  }
                  placeholder="Short, search-friendly summary of the homepage"
                />
                <p className="text-xs text-slate-500">
                  {(draft.hero.metaDescription || '').length}/160 suggested characters
                </p>
              </div>

              <div className="space-y-3">
                <Label>Preview state</Label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={draft.hero.previewState !== 'draft' ? 'default' : 'outline'}
                    onClick={() =>
                      updateDraftState((current) => ({
                        ...current,
                        hero: { ...current.hero, previewState: 'live' },
                      }))
                    }
                  >
                    Live preview
                  </Button>
                  <Button
                    variant={draft.hero.previewState === 'draft' ? 'default' : 'outline'}
                    onClick={() =>
                      updateDraftState((current) => ({
                        ...current,
                        hero: { ...current.hero, previewState: 'draft' },
                      }))
                    }
                  >
                    Draft preview
                  </Button>
                </div>
              </div>
            </div>

            <aside className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-sm font-semibold text-slate-900">Search preview</p>
              <div className="mt-4 space-y-1 rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-sm text-emerald-700">sealand.com</p>
                <p className="text-base font-medium text-sky-700">
                  {draft.hero.metaTitle?.trim() || draft.hero.title.trim() || 'Homepage title'}
                </p>
                <p className="text-sm leading-6 text-slate-600">
                  {draft.hero.metaDescription?.trim() ||
                    draft.hero.subtitle.trim() ||
                    'Add a focused meta description for search and social snippets.'}
                </p>
              </div>
              {seoSection?.warnings.length ? (
                <ul className="mt-4 space-y-2">
                  {seoSection.warnings.map((issue) => (
                    <li key={issue} className="text-sm text-slate-600">
                      - {issue}
                    </li>
                  ))}
                </ul>
              ) : null}
            </aside>
          </div>
        </AdminFormSection>
      </TabsContent>

      <TabsContent
        value="featured-tours"
        className={activeTab && activeTab !== 'featured-tours' ? 'hidden' : 'mt-0'}
      >
        <AdminFormSection
          surface="plain"
          title="Featured tours"
          description="Select the tours that belong in the homepage spotlight and control their order."
          actions={
            <div className="flex items-center gap-2">
              <Badge variant="outline">{draft.featuredTourIds.length} selected</Badge>
              {toursSection ? (
                <Badge
                  className={getReadinessBadgeClassName(toursSection.status)}
                  variant="outline"
                >
                  {toursSection.status}
                </Badge>
              ) : null}
            </div>
          }
        >
          <div className="grid gap-5 xl:grid-cols-[1.25fr_0.95fr]">
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Available tours</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Choose the tours that should appear in the homepage merchandising lineup.
                </p>
              </div>
              <div className="max-h-[28rem] space-y-2 overflow-y-auto p-4">
                {allTours.map((tour) => {
                  const checked = draft.featuredTourIds.includes(tour.id);
                  return (
                    <label
                      key={tour.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => toggleFeaturedTour(tour.id, Boolean(value))}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900">{tour.title}</p>
                        <p className="text-xs text-slate-500">
                          {getNamedEntityName(tour.category, 'Uncategorized')} -{' '}
                          {getNamedEntityName(tour.location, 'No location')}
                        </p>
                      </div>
                      <Badge variant="outline">{tour.status ?? 'draft'}</Badge>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="border-b border-slate-200 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Homepage ranking</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Order the selected tours the way guests should see them.
                </p>
              </div>
              <div className="max-h-[28rem] space-y-3 overflow-y-auto p-4">
                {orderedFeaturedTours.length === 0 ? (
                  <EmptyRankingState copy="Select at least one tour to build the homepage ranking." />
                ) : (
                  orderedFeaturedTours.map((tour, index) => (
                    <div key={tour.id} className="rounded-xl border border-slate-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
                            Slot {index + 1}
                          </p>
                          <p className="truncate font-medium text-slate-900">{tour.title}</p>
                          <p className="text-xs text-slate-500">
                            {tour.rating ?? 0}/5 rating - {tour.reviewCount ?? 0} reviews
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => onMoveFeaturedTour(tour.id, -1)}
                          >
                            <ArrowUp />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => onMoveFeaturedTour(tour.id, 1)}
                          >
                            <ArrowDown />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </AdminFormSection>
      </TabsContent>

      <TabsContent
        value="social-proof"
        className={activeTab && activeTab !== 'social-proof' ? 'hidden' : 'mt-0'}
      >
        <AdminFormSection
          surface="plain"
          title="Social proof"
          description="Curate the customer reviews that should support the homepage story."
          actions={
            <div className="flex items-center gap-2">
              <Badge variant="outline">{draft.featuredReviewIds.length} selected</Badge>
              {reviewsSection ? (
                <Badge
                  className={getReadinessBadgeClassName(reviewsSection.status)}
                  variant="outline"
                >
                  {reviewsSection.status}
                </Badge>
              ) : null}
            </div>
          }
        >
          <div className="grid gap-5 xl:grid-cols-[1.22fr_0.98fr]">
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Review pool</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Pick the reviews that best reinforce the featured experience mix.
                </p>
              </div>
              <div className="max-h-[28rem] space-y-2 overflow-y-auto p-4">
                {allReviews.map((review) => {
                  const checked = draft.featuredReviewIds.includes(review.id);
                  return (
                    <label
                      key={review.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 px-3 py-3"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => toggleFeaturedReview(review.id, Boolean(value))}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-slate-900">
                            {review.user?.name || 'Guest'}
                          </p>
                          <Badge variant="outline">
                            {review.rating ?? review.overallRating ?? 0}/5
                          </Badge>
                          {review.verified ? <Badge variant="secondary">Verified</Badge> : null}
                          {review.sourceLabel ? (
                            <Badge variant="outline">{review.sourceLabel}</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {review.tour?.title || 'Tour review'}
                        </p>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                          {review.comment || review.content || 'No written feedback provided.'}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="border-b border-slate-200 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Homepage review order</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Move the strongest proof higher so it appears earlier in the page flow.
                </p>
              </div>
              <div className="max-h-[28rem] space-y-3 overflow-y-auto p-4">
                {orderedFeaturedReviews.length === 0 ? (
                  <EmptyRankingState copy="Select at least one review to build the homepage proof stack." />
                ) : (
                  orderedFeaturedReviews.map((review, index) => (
                    <div
                      key={review.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
                            Slot {index + 1}
                          </p>
                          <p className="font-medium text-slate-900">
                            {review.user?.name || 'Guest'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {review.tour?.title || 'Tour review'} -{' '}
                            {review.sourceLabel || (review.verified ? 'Verified' : 'Unverified')}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => onMoveFeaturedReview(review.id, -1)}
                          >
                            <ArrowUp />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={() => onMoveFeaturedReview(review.id, 1)}
                          >
                            <ArrowDown />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </AdminFormSection>
      </TabsContent>

      <TabsContent
        value="destinations"
        className={activeTab && activeTab !== 'destinations' ? 'hidden' : 'mt-0'}
      >
        <AdminFormSection
          surface="plain"
          title="Destinations"
          description="Control which destinations stay visible and the order they appear in discovery modules."
          actions={
            <div className="flex items-center gap-2">
              <Badge variant="outline">{draft.visibleDestinationIds.length} visible</Badge>
              {destinationsSection ? (
                <Badge
                  className={getReadinessBadgeClassName(destinationsSection.status)}
                  variant="outline"
                >
                  {destinationsSection.status}
                </Badge>
              ) : null}
            </div>
          }
        >
          <div className="grid gap-3">
            {orderedDestinations.map((destination, index) => (
              <div
                key={destination.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
                    Position {index + 1}
                  </p>
                  <p className="font-medium text-slate-900">{destination.name}</p>
                  <p className="text-xs text-slate-500">
                    {destination.tourCount ?? 0} linked tours -{' '}
                    {destination.langKey || 'default label'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={
                      draft.visibleDestinationIds.includes(destination.id) ? 'default' : 'outline'
                    }
                    onClick={() => toggleDestinationVisibility(destination.id)}
                  >
                    {draft.visibleDestinationIds.includes(destination.id) ? 'Visible' : 'Hidden'}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => onMoveDestination(destination.id, -1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => onMoveDestination(destination.id, 1)}
                  >
                    <ArrowDown />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </AdminFormSection>
      </TabsContent>
    </>
  );
}
