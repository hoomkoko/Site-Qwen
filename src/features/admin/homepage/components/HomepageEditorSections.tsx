'use client';

import type { FieldErrors } from 'react-hook-form';
import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';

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

function getSectionIssueCount(section: HomepageReadinessSection) {
  return section.blockers.length + section.warnings.length;
}

function getNamedEntityName(
  value: { name?: string | null } | string | null | undefined,
  fallback: string
) {
  return typeof value === 'object' && value ? value.name || fallback : fallback;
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

type VersionLike = {
  id: string;
  versionNumber: number;
  status: string;
  publishedAt: string;
  createdByEmail?: string | null;
  rolledBackFromVersion?: string | number | null;
  changeSummary?: {
    changedSections?: string[];
  } | null;
};

export interface HomepageEditorSectionsProps {
  allReviews: ReviewLike[];
  allTours: TourLike[];
  draft: HomepageDraft;
  formErrors: FieldErrors<HomepageDraft>;
  liveInsights?: {
    featuredTourCount?: number | null;
    featuredReviewCount?: number | null;
    destinationCount?: number | null;
  } | null;
  onMoveDestination: (destinationId: string, direction: -1 | 1) => void;
  onMoveFeaturedReview: (reviewId: string, direction: -1 | 1) => void;
  onMoveFeaturedTour: (tourId: string, direction: -1 | 1) => void;
  onOpenSection: (sectionKey: string) => void;
  onRollback: (versionId: string) => void;
  orderedDestinations: DestinationLike[];
  orderedFeaturedReviews: ReviewLike[];
  orderedFeaturedTours: TourLike[];
  readiness: {
    status: HomepageReadinessState;
    blockers: string[];
    warnings: string[];
    sections: HomepageReadinessSection[];
  };
  rollbackVersionId: string | null;
  setHeroImageMode: (mode: 'category' | 'custom') => void;
  toggleDestinationVisibility: (destinationId: string) => void;
  toggleFeaturedReview: (reviewId: string, checked: boolean) => void;
  toggleFeaturedTour: (tourId: string, checked: boolean) => void;
  updateDraftState: (updater: (current: HomepageDraft) => HomepageDraft) => void;
  versionHistory: VersionLike[];
}

export function HomepageEditorSections({
  allReviews,
  allTours,
  draft,
  formErrors,
  onMoveDestination,
  onMoveFeaturedReview,
  onMoveFeaturedTour,
  onOpenSection,
  onRollback,
  orderedDestinations,
  orderedFeaturedReviews,
  orderedFeaturedTours,
  readiness,
  rollbackVersionId,
  setHeroImageMode,
  toggleDestinationVisibility,
  toggleFeaturedReview,
  toggleFeaturedTour,
  updateDraftState,
  versionHistory,
}: HomepageEditorSectionsProps) {
  return (
    <>
      <AdminFormSection
        title="Launch readiness"
        description="Review section-level confidence before you publish. Blockers stop release, warnings highlight areas worth tightening."
      >
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-5">
          {readiness.sections.map((section) => (
            <button
              key={section.key}
              type="button"
              className="flex min-h-[10rem] flex-col rounded-2xl border border-slate-200 p-4 text-left transition hover:border-slate-300 hover:bg-slate-50"
              onClick={() => onOpenSection(section.key)}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{section.label}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {getSectionIssueCount(section)} issue
                    {getSectionIssueCount(section) === 1 ? '' : 's'}
                  </p>
                </div>
                <Badge className={getReadinessBadgeClassName(section.status)} variant="outline">
                  {section.status}
                </Badge>
              </div>
              <p className="mt-4 text-sm text-slate-600">{section.summary}</p>
              <span className="mt-auto pt-4 text-xs font-medium text-slate-500">
                Open {section.label.toLowerCase()}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <Badge className={getReadinessBadgeClassName(readiness.status)} variant="outline">
            Homepage status: {readiness.status}
          </Badge>
          <Badge variant="outline">{readiness.blockers.length} blockers</Badge>
          <Badge variant="outline">{readiness.warnings.length} warnings</Badge>
        </div>
      </AdminFormSection>

      <AdminFormSection
        title="Publish history"
        description="Review recent homepage versions, see who published them, and roll back when a release needs to be reversed."
      >
        <div className="grid gap-3">
          {versionHistory.length === 0 ? (
            <p className="text-sm text-slate-500">
              No published homepage versions yet. The first publish will start the version history.
            </p>
          ) : (
            versionHistory.map((version) => {
              const changedSections = Array.isArray(version.changeSummary?.changedSections)
                ? version.changeSummary?.changedSections
                : [];

              return (
                <div
                  key={version.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">v{version.versionNumber}</Badge>
                      <Badge variant="outline">{version.status}</Badge>
                      <span className="text-xs text-slate-500">
                        Published {new Date(version.publishedAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {version.createdByEmail || 'Unknown admin'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Changed sections:{' '}
                      {changedSections.length > 0
                        ? changedSections.join(', ')
                        : 'No summary available'}
                    </p>
                    {version.rolledBackFromVersion ? (
                      <p className="text-xs text-slate-500">
                        Rolled back from version {version.rolledBackFromVersion}
                      </p>
                    ) : null}
                  </div>

                  <Button
                    variant="outline"
                    disabled={rollbackVersionId === version.id}
                    onClick={() => onRollback(version.id)}
                  >
                    <RotateCcw data-icon="inline-start" />
                    {rollbackVersionId === version.id
                      ? 'Rolling back...'
                      : 'Rollback to this version'}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </AdminFormSection>

      <TabsContent value="hero" className="mt-0">
        <AdminFormSection
          title="Hero configuration"
          description="Set the homepage headline, subtitle, and visual strategy for the first impression."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2">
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
              />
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
                disabled={draft.hero.imageMode === 'custom'}
              />
            </div>
          </div>

          <div className="space-y-2">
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
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant={draft.hero.imageMode === 'category' ? 'default' : 'outline'}
              onClick={() => setHeroImageMode('category')}
            >
              Auto by gallery category
            </Button>
            <Button
              variant={draft.hero.imageMode === 'custom' ? 'default' : 'outline'}
              onClick={() => setHeroImageMode('custom')}
            >
              Curated custom images
            </Button>
          </div>

          <div className="space-y-2">
            <AdminMediaCollectionField
              label="Custom hero media"
              value={draft.hero.imageUrls}
              onChange={(imageUrls) =>
                updateDraftState((current) => ({
                  ...current,
                  hero: {
                    ...current.hero,
                    imageUrls,
                  },
                }))
              }
              helperText="Use curated media when the homepage hero needs a specific storytelling order."
              pickerTitle="Choose homepage hero media"
              pickerDescription="Select and reorder the images that should appear in the homepage hero."
              disabled={draft.hero.imageMode !== 'custom'}
              showUrlFallback={false}
            />
          </div>
        </AdminFormSection>
      </TabsContent>

      <TabsContent value="seo" className="mt-0">
        <AdminFormSection
          title="Homepage SEO and preview state"
          description="Keep the homepage metadata aligned with search intent while controlling whether the admin preview represents draft or live content."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="lg:col-span-2">
              <AdminValidationSummary
                errors={formErrors}
                title="Fix these homepage fields before saving or publishing."
              />
            </div>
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
              <Label>Preview state</Label>
              <div className="flex flex-wrap gap-3">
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
        </AdminFormSection>
      </TabsContent>

      <TabsContent value="featured-tours" className="mt-0">
        <AdminFormSection
          title="Featured tours"
          description="Select the tours to spotlight on the homepage and control their ranking."
        >
          <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
            <div className="rounded-2xl border border-slate-200">
              <div className="border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Available tours</h3>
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

            <div className="rounded-2xl border border-slate-200">
              <div className="border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Homepage ranking</h3>
              </div>
              <div className="max-h-[28rem] space-y-3 overflow-y-auto p-4">
                {orderedFeaturedTours.map((tour) => (
                  <div key={tour.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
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
                ))}
              </div>
            </div>
          </div>
        </AdminFormSection>
      </TabsContent>

      <TabsContent value="social-proof" className="mt-0">
        <AdminFormSection
          title="Featured reviews"
          description="Curate the testimonials that carry the strongest social proof on the homepage."
        >
          <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
            <div className="rounded-2xl border border-slate-200">
              <div className="border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Review pool</h3>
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

            <div className="rounded-2xl border border-slate-200">
              <div className="border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">Homepage review order</h3>
              </div>
              <div className="max-h-[28rem] space-y-3 overflow-y-auto p-4">
                {orderedFeaturedReviews.map((review) => (
                  <div key={review.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">{review.user?.name || 'Guest'}</p>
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
                ))}
              </div>
            </div>
          </div>
        </AdminFormSection>
      </TabsContent>

      <TabsContent value="destinations" className="mt-0">
        <AdminFormSection
          title="Destination ordering"
          description="Control how destinations appear in discovery modules and homepage exploration areas."
        >
          <div className="grid gap-3">
            {orderedDestinations.map((destination) => (
              <div
                key={destination.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
              >
                <div>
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
                  <Badge variant="outline">
                    #{draft.destinationOrderIds.indexOf(destination.id) + 1}
                  </Badge>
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
