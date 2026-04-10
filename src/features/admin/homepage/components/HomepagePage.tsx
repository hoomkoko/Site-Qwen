'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Eye, RotateCcw, Save, Sparkles, Star, Trophy } from 'lucide-react';

import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  adminApi,
  toursApi,
  type AdminHomepageDocument,
  type AdminHomepageResponse,
} from '@/lib/api-client';
import {
  AdminChangeHistoryPanel,
  AdminDiffPreview,
  AdminEditorShell,
  AdminEntityCompleteness,
  AdminErrorState,
  AdminFormSection,
  AdminLoadingState,
  AdminMediaCollectionField,
  AdminStatsStrip,
  AdminStickySaveBar,
  AdminUnsavedChangesDialog,
} from '@/features/admin/shared/components';
import { useAdminUnsavedChangesGuard } from '@/features/admin/shared/hooks/use-admin-unsaved-changes-guard';
import { evaluateHomepageCompleteness } from '@/features/admin/shared/lib/entity-completeness';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { hasAdminCapability } from '@/features/admin/shared/utils/permissions';
import {
  evaluateHomepageReadiness,
  type HomepageReadinessSection,
  type HomepageReadinessState,
} from '@/features/admin/homepage/lib/homepage-readiness';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useHomepageQuery } from '@/features/admin/homepage/queries';
import { useAuth } from '@/context/AuthContext';

type HomepageDraft = {
  hero: AdminHomepageResponse['hero'];
  featuredTourIds: string[];
  featuredReviewIds: string[];
  destinationOrderIds: string[];
  visibleDestinationIds: string[];
};

function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function buildDraft(data: AdminHomepageDocument): HomepageDraft {
  return {
    hero: data.hero,
    featuredTourIds: data.featuredTours.map((tour) => tour.id),
    featuredReviewIds: data.featuredReviews.map((review) => review.id),
    destinationOrderIds: data.destinations.map((destination) => destination.id),
    visibleDestinationIds: data.destinations
      .filter((destination) => destination.isVisible !== false)
      .map((destination) => destination.id),
  };
}

function moveId(ids: string[], id: string, direction: -1 | 1) {
  const index = ids.indexOf(id);
  const nextIndex = index + direction;

  if (index < 0 || nextIndex < 0 || nextIndex >= ids.length) {
    return ids;
  }

  const nextIds = [...ids];
  const [current] = nextIds.splice(index, 1);
  nextIds.splice(nextIndex, 0, current);
  return nextIds;
}

function getNamedEntityName(
  value: { name?: string | null } | string | null | undefined,
  fallback: string
) {
  return typeof value === 'object' && value ? value.name || fallback : fallback;
}

function buildDiffSnapshot(
  draft: HomepageDraft,
  data: AdminHomepageDocument | undefined,
  tourCount: number,
  reviewCount: number,
  destinationCount: number
) {
  return {
    heroTitle: draft.hero.title,
    heroSubtitle: draft.hero.subtitle,
    heroMode: draft.hero.imageMode,
    heroCategory: draft.hero.galleryCategory,
    heroImageCount: draft.hero.imageUrls.length,
    previewState: draft.hero.previewState || 'live',
    metaTitle: draft.hero.metaTitle || '',
    metaDescriptionLength: draft.hero.metaDescription?.length ?? 0,
    featuredTours: tourCount,
    featuredReviews: reviewCount,
    destinations: destinationCount,
    visibleDestinations: draft.visibleDestinationIds.length,
    currentFeaturedTours: data?.featuredTours.length ?? 0,
    currentFeaturedReviews: data?.featuredReviews.length ?? 0,
    currentDestinations: data?.destinations.length ?? 0,
    currentVisibleDestinations: data?.insights?.visibleDestinationCount ?? 0,
  };
}

function buildHomepagePayload(draft: HomepageDraft) {
  return {
    hero: draft.hero,
    featuredTourIds: draft.featuredTourIds,
    featuredReviewIds: draft.featuredReviewIds,
    destinationOrderIds: draft.destinationOrderIds,
    visibleDestinationIds: draft.visibleDestinationIds,
  };
}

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

export default function HomepagePage() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const homepageQuery = useHomepageQuery();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const [activeTab, setActiveTab] = useState('hero');
  const [draft, setDraft] = useState<HomepageDraft | null>(null);
  const [baseline, setBaseline] = useState<HomepageDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [rollbackVersionId, setRollbackVersionId] = useState<string | null>(null);

  const [toursQuery, reviewsQuery] = useQueries({
    queries: [
      {
        queryKey: ['admin', 'homepage', 'tour-pool'],
        queryFn: () => toursApi.list({ limit: '200', page: '1' }),
      },
      {
        queryKey: ['admin', 'homepage', 'review-pool'],
        queryFn: () => adminApi.reviews({ limit: '100', page: '1' }),
      },
    ],
  });

  useEffect(() => {
    if (!homepageQuery.data) {
      return;
    }

    const nextDraft = buildDraft(homepageQuery.data.draft ?? homepageQuery.data);
    setDraft(nextDraft);
    setBaseline(nextDraft);
  }, [homepageQuery.data]);

  const refreshHomepage = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.homepage.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all }),
    ]);
  }, [queryClient]);

  const allTours = useMemo(() => toursQuery.data?.tours ?? [], [toursQuery.data?.tours]);
  const allReviews = useMemo(() => reviewsQuery.data?.reviews ?? [], [reviewsQuery.data?.reviews]);
  const liveDocument = homepageQuery.data?.live ?? homepageQuery.data;
  const publishedDraft = useMemo(
    () => (liveDocument ? buildDraft(liveDocument) : null),
    [liveDocument]
  );
  const versionHistory = homepageQuery.data?.versions ?? [];
  const canReadAudit = hasAdminCapability(user?.role, 'audit:read');

  const orderedFeaturedTours = useMemo(() => {
    if (!draft) {
      return [];
    }

    const tourMap = new Map(allTours.map((tour) => [tour.id, tour]));
    return draft.featuredTourIds.map((id) => tourMap.get(id)).filter(isDefined);
  }, [allTours, draft]);

  const orderedFeaturedReviews = useMemo(() => {
    if (!draft) {
      return [];
    }

    const reviewMap = new Map(allReviews.map((review) => [review.id, review]));
    return draft.featuredReviewIds.map((id) => reviewMap.get(id)).filter(isDefined);
  }, [allReviews, draft]);

  const orderedDestinations = useMemo(() => {
    const destinationSource = homepageQuery.data?.draft ?? homepageQuery.data;

    if (!draft || !destinationSource) {
      return [];
    }

    const destinationMap = new Map(
      destinationSource.destinations.map((destination) => [destination.id, destination])
    );

    return draft.destinationOrderIds.map((id) => destinationMap.get(id)).filter(isDefined);
  }, [draft, homepageQuery.data]);

  const isDirty = useMemo(() => {
    if (!draft || !baseline) {
      return false;
    }

    return JSON.stringify(draft) !== JSON.stringify(baseline);
  }, [baseline, draft]);

  const readiness = useMemo(() => {
    if (!draft) {
      return evaluateHomepageReadiness({
        hero: {
          title: '',
          subtitle: '',
          imageMode: 'category',
          galleryCategory: '',
          imageUrls: [],
          metaTitle: '',
          metaDescription: '',
          previewState: 'live',
        },
        featuredTourIds: [],
        featuredReviewIds: [],
        destinationOrderIds: [],
        visibleDestinationIds: [],
      });
    }

    return evaluateHomepageReadiness({
      hero: draft.hero,
      featuredTourIds: draft.featuredTourIds,
      featuredReviewIds: draft.featuredReviewIds,
      destinationOrderIds: draft.destinationOrderIds,
      visibleDestinationIds: draft.visibleDestinationIds,
      featuredTours: orderedFeaturedTours.map((tour) => ({
        ...tour,
        category:
          typeof tour.category === 'object' && tour.category
            ? { id: tour.category.id, name: tour.category.name }
            : null,
        location:
          typeof tour.location === 'object' && tour.location
            ? { id: tour.location.id, name: tour.location.name }
            : null,
      })),
      featuredReviews: orderedFeaturedReviews,
      destinations: orderedDestinations.map((destination) => ({
        ...destination,
        isVisible: draft.visibleDestinationIds.includes(destination.id),
      })),
    });
  }, [draft, orderedDestinations, orderedFeaturedReviews, orderedFeaturedTours]);

  const homepageCompleteness = useMemo(() => {
    if (!draft) {
      return evaluateHomepageCompleteness({
        hero: {
          title: '',
          subtitle: '',
          imageMode: 'category',
          galleryCategory: '',
          imageUrls: [],
          metaTitle: '',
          metaDescription: '',
          previewState: 'live',
        },
        featuredTourIds: [],
        featuredReviewIds: [],
        destinationOrderIds: [],
        visibleDestinationIds: [],
        featuredTours: [],
      });
    }

    return evaluateHomepageCompleteness({
      hero: draft.hero,
      featuredTourIds: draft.featuredTourIds,
      featuredReviewIds: draft.featuredReviewIds,
      destinationOrderIds: draft.destinationOrderIds,
      visibleDestinationIds: draft.visibleDestinationIds,
      featuredTours: orderedFeaturedTours.map((tour) => ({
        status: tour.status,
      })),
    });
  }, [draft, orderedFeaturedTours]);

  const beforeSnapshot = publishedDraft
    ? buildDiffSnapshot(
        publishedDraft,
        liveDocument,
        publishedDraft.featuredTourIds.length,
        publishedDraft.featuredReviewIds.length,
        publishedDraft.destinationOrderIds.length
      )
    : undefined;

  const afterSnapshot = draft
    ? buildDiffSnapshot(
        draft,
        liveDocument,
        draft.featuredTourIds.length,
        draft.featuredReviewIds.length,
        draft.destinationOrderIds.length
      )
    : undefined;

  const handleSave = useCallback(async () => {
    if (!draft) {
      return false;
    }

    setIsSaving(true);

    try {
      await adminApi.updateHomepage(buildHomepagePayload(draft));

      setBaseline(draft);
      toast('Homepage draft saved.', 'success');
      await refreshHomepage();
      return true;
    } catch {
      toast('Failed to save homepage draft.', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [draft, refreshHomepage]);

  const unsavedChangesGuard = useAdminUnsavedChangesGuard({
    isDirty,
    onSave: handleSave,
  });

  const shellSaveStatus = isSaving || isPublishing ? 'saving' : isDirty ? 'unsaved' : 'saved';

  const handlePublish = useCallback(async () => {
    if (!draft) {
      return;
    }

    const firstBlockedSection = readiness.sections.find((section) => section.status === 'blocked');
    if (firstBlockedSection) {
      setActiveTab(firstBlockedSection.key);
      toast(firstBlockedSection.summary, 'error');
      return;
    }

    setIsPublishing(true);

    try {
      if (isDirty) {
        await adminApi.updateHomepage(buildHomepagePayload(draft));
      }

      await adminApi.publishHomepage();
      toast('Homepage changes published.', 'success');
      await refreshHomepage();
    } catch {
      toast('Failed to publish homepage changes.', 'error');
    } finally {
      setIsPublishing(false);
    }
  }, [draft, isDirty, readiness.sections, refreshHomepage]);

  const handleRollback = useCallback(
    async (versionId: string) => {
      askConfirm(
        'Rollback homepage?',
        'This will replace the current live homepage with the selected historical version and create a rollback record in version history.',
        async () => {
          setRollbackVersionId(versionId);

          try {
            await adminApi.rollbackHomepage(versionId);
            toast('Homepage rolled back successfully.', 'success');
            await refreshHomepage();
          } catch {
            toast('Failed to roll back the homepage.', 'error');
          } finally {
            setRollbackVersionId(null);
          }
        }
      );
    },
    [askConfirm, refreshHomepage]
  );

  const handlePreview = useCallback(async () => {
    if (!draft || isSaving || isPublishing) {
      return;
    }

    const previewWindow = window.open('', '_blank', 'noopener,noreferrer');
    const previewState = draft.hero.previewState === 'draft' ? 'draft' : 'live';

    const opened = await unsavedChangesGuard.saveBeforeContinuing(() => {
      const previewHref =
        homepageQuery.data?.previewUrls?.[previewState] ??
        `/api/admin/homepage/preview?state=${previewState}`;

      if (previewWindow) {
        previewWindow.location.href = previewHref;
        return;
      }

      window.open(previewHref, '_blank', 'noopener,noreferrer');
    });

    if (!opened) {
      previewWindow?.close();
    }
  }, [draft, homepageQuery.data?.previewUrls, isPublishing, isSaving, unsavedChangesGuard]);

  const handleBack = useCallback(() => {
    unsavedChangesGuard.requestTransition(() => router.push(adminRoutes.dashboard()));
  }, [router, unsavedChangesGuard]);
  const workspaceNavItems = readiness.sections.map((section) => ({
    id: section.key,
    label: section.label,
    active: activeTab === section.key,
    onSelect: () => setActiveTab(section.key),
    status: section.status,
  }));
  const inspector = (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">Release snapshot</p>
        <div className="mt-4 space-y-3">
          {[
            ['Status', readiness.status],
            ['Blockers', String(readiness.blockers.length)],
            ['Warnings', String(readiness.warnings.length)],
            ['Featured tours', String(draft?.featuredTourIds.length ?? 0)],
            ['Featured reviews', String(draft?.featuredReviewIds.length ?? 0)],
            ['Visible destinations', String(draft?.visibleDestinationIds.length ?? 0)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="font-medium capitalize text-slate-900">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <AdminEntityCompleteness
        report={homepageCompleteness}
        title="Production readiness"
        description="Check whether the homepage configuration is ready for live merchandising before you publish."
      />

      {canReadAudit ? (
        <AdminChangeHistoryPanel
          targetType="Homepage"
          entityLabel="homepage"
          description="Recent homepage draft saves, publishes, and rollbacks recorded by the admin system."
        />
      ) : null}
    </div>
  );

  if (homepageQuery.isPending || toursQuery.isPending || reviewsQuery.isPending || !draft) {
    return <AdminLoadingState label="Loading homepage modules..." />;
  }

  if (homepageQuery.error || toursQuery.error || reviewsQuery.error) {
    return (
      <AdminErrorState
        title="Homepage editor unavailable"
        message="The homepage configuration could not be loaded right now."
        onRetry={() => {
          void refreshHomepage();
        }}
      />
    );
  }

  return (
    <>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-6">
        <AdminEditorShell
          title="Homepage Modules"
          subtitle="Manage the hero, featured inventory, social proof, and destination ordering from one modular homepage workspace."
          saveStatus={shellSaveStatus}
          onBack={handleBack}
          backLabel="Back"
          headerMeta={
            <>
              <Badge variant="secondary">
                {liveDocument?.insights?.featuredTourCount ?? 0} live featured tours
              </Badge>
              <Badge variant="outline">
                {liveDocument?.insights?.featuredReviewCount ?? 0} live featured reviews
              </Badge>
              <Badge variant="outline">
                {liveDocument?.insights?.destinationCount ?? 0} destinations
              </Badge>
              <Badge variant="outline">{draft.hero.previewState || 'live'} preview state</Badge>
              <Badge variant="outline">{versionHistory.length} versions</Badge>
              {readiness.blockers.length ? (
                <Badge className="border-red-200 bg-red-50 text-red-700" variant="outline">
                  {readiness.blockers.length} publish blockers
                </Badge>
              ) : null}
              {readiness.warnings.length ? (
                <Badge className="border-amber-200 bg-amber-50 text-amber-700" variant="outline">
                  {readiness.warnings.length} readiness warnings
                </Badge>
              ) : null}
            </>
          }
          actions={
            <>
              <Button variant="outline" onClick={() => void handlePreview()}>
                <Eye data-icon="inline-start" />
                Preview homepage
              </Button>
              <Button onClick={() => void handleSave()} disabled={!isDirty || isSaving}>
                <Save data-icon="inline-start" />
                {isSaving ? 'Saving draft...' : 'Save draft'}
              </Button>
              <Button onClick={() => void handlePublish()} disabled={isPublishing}>
                <Save data-icon="inline-start" />
                {isPublishing ? 'Publishing...' : 'Publish homepage'}
              </Button>
            </>
          }
          navItems={workspaceNavItems}
          navTitle="Homepage modules"
          inspector={inspector}
          inspectorTitle="Release health"
        >
          <AdminStatsStrip
            items={[
              {
                label: 'Hero mode',
                value: draft.hero.imageMode === 'custom' ? 'Curated media' : 'Gallery category',
                icon: Sparkles,
                hint:
                  draft.hero.imageMode === 'custom'
                    ? `${draft.hero.imageUrls.length} custom media URLs`
                    : `Category: ${draft.hero.galleryCategory || 'fotolar'}`,
              },
              {
                label: 'Featured tours',
                value: draft.featuredTourIds.length,
                icon: Trophy,
                hint: 'Manual ordering is reflected on the homepage',
              },
              {
                label: 'Social proof',
                value: draft.featuredReviewIds.length,
                icon: Star,
                hint: 'Featured reviews currently highlighted on the homepage',
              },
              {
                label: 'Visible destinations',
                value: draft.visibleDestinationIds.length,
                icon: Eye,
                hint: 'Destinations still visible on discovery surfaces',
              },
            ]}
          />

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
                  onClick={() => setActiveTab(section.key)}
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
                  No published homepage versions yet. The first publish will start the version
                  history.
                </p>
              ) : (
                versionHistory.map((version) => {
                  const changedSections = Array.isArray(version.changeSummary?.changedSections)
                    ? version.changeSummary.changedSections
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
                        onClick={() => {
                          void handleRollback(version.id);
                        }}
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
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              hero: { ...current.hero, title: event.target.value },
                            }
                          : current
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hero-category">Gallery category</Label>
                  <Input
                    id="hero-category"
                    value={draft.hero.galleryCategory}
                    onChange={(event) =>
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              hero: { ...current.hero, galleryCategory: event.target.value },
                            }
                          : current
                      )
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
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            hero: { ...current.hero, subtitle: event.target.value },
                          }
                        : current
                    )
                  }
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant={draft.hero.imageMode === 'category' ? 'default' : 'outline'}
                  onClick={() =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            hero: { ...current.hero, imageMode: 'category' },
                          }
                        : current
                    )
                  }
                >
                  Auto by gallery category
                </Button>
                <Button
                  variant={draft.hero.imageMode === 'custom' ? 'default' : 'outline'}
                  onClick={() =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            hero: { ...current.hero, imageMode: 'custom' },
                          }
                        : current
                    )
                  }
                >
                  Curated custom images
                </Button>
              </div>

              <div className="space-y-2">
                <AdminMediaCollectionField
                  label="Custom hero media"
                  value={draft.hero.imageUrls}
                  onChange={(imageUrls) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            hero: {
                              ...current.hero,
                              imageUrls,
                            },
                          }
                        : current
                    )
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
                <div className="space-y-2">
                  <Label htmlFor="hero-meta-title">Meta title</Label>
                  <Input
                    id="hero-meta-title"
                    value={draft.hero.metaTitle || ''}
                    onChange={(event) =>
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              hero: { ...current.hero, metaTitle: event.target.value },
                            }
                          : current
                      )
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
                        setDraft((current) =>
                          current
                            ? {
                                ...current,
                                hero: { ...current.hero, previewState: 'live' },
                              }
                            : current
                        )
                      }
                    >
                      Live preview
                    </Button>
                    <Button
                      variant={draft.hero.previewState === 'draft' ? 'default' : 'outline'}
                      onClick={() =>
                        setDraft((current) =>
                          current
                            ? {
                                ...current,
                                hero: { ...current.hero, previewState: 'draft' },
                              }
                            : current
                        )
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
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            hero: { ...current.hero, metaDescription: event.target.value },
                          }
                        : current
                    )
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
                            onCheckedChange={(value) =>
                              setDraft((current) =>
                                current
                                  ? {
                                      ...current,
                                      featuredTourIds: value
                                        ? [...current.featuredTourIds, tour.id]
                                        : current.featuredTourIds.filter((id) => id !== tour.id),
                                    }
                                  : current
                              )
                            }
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
                              onClick={() =>
                                setDraft((current) =>
                                  current
                                    ? {
                                        ...current,
                                        featuredTourIds: moveId(
                                          current.featuredTourIds,
                                          tour.id,
                                          -1
                                        ),
                                      }
                                    : current
                                )
                              }
                            >
                              <ArrowUp />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="outline"
                              onClick={() =>
                                setDraft((current) =>
                                  current
                                    ? {
                                        ...current,
                                        featuredTourIds: moveId(
                                          current.featuredTourIds,
                                          tour.id,
                                          1
                                        ),
                                      }
                                    : current
                                )
                              }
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
                            onCheckedChange={(value) =>
                              setDraft((current) =>
                                current
                                  ? {
                                      ...current,
                                      featuredReviewIds: value
                                        ? [...current.featuredReviewIds, review.id]
                                        : current.featuredReviewIds.filter(
                                            (id) => id !== review.id
                                          ),
                                    }
                                  : current
                              )
                            }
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
                              onClick={() =>
                                setDraft((current) =>
                                  current
                                    ? {
                                        ...current,
                                        featuredReviewIds: moveId(
                                          current.featuredReviewIds,
                                          review.id,
                                          -1
                                        ),
                                      }
                                    : current
                                )
                              }
                            >
                              <ArrowUp />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="outline"
                              onClick={() =>
                                setDraft((current) =>
                                  current
                                    ? {
                                        ...current,
                                        featuredReviewIds: moveId(
                                          current.featuredReviewIds,
                                          review.id,
                                          1
                                        ),
                                      }
                                    : current
                                )
                              }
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
                          draft.visibleDestinationIds.includes(destination.id)
                            ? 'default'
                            : 'outline'
                        }
                        onClick={() =>
                          setDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  visibleDestinationIds: current.visibleDestinationIds.includes(
                                    destination.id
                                  )
                                    ? current.visibleDestinationIds.filter(
                                        (id) => id !== destination.id
                                      )
                                    : [...current.visibleDestinationIds, destination.id],
                                }
                              : current
                          )
                        }
                      >
                        {draft.visibleDestinationIds.includes(destination.id)
                          ? 'Visible'
                          : 'Hidden'}
                      </Button>
                      <Badge variant="outline">
                        #{draft.destinationOrderIds.indexOf(destination.id) + 1}
                      </Badge>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() =>
                          setDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  destinationOrderIds: moveId(
                                    current.destinationOrderIds,
                                    destination.id,
                                    -1
                                  ),
                                }
                              : current
                          )
                        }
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() =>
                          setDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  destinationOrderIds: moveId(
                                    current.destinationOrderIds,
                                    destination.id,
                                    1
                                  ),
                                }
                              : current
                          )
                        }
                      >
                        <ArrowDown />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </AdminFormSection>
          </TabsContent>

          <AdminDiffPreview
            before={beforeSnapshot}
            after={afterSnapshot}
            title="Homepage change preview"
          />

          <AdminStickySaveBar
            isDirty={isDirty}
            isSaving={isSaving}
            onSave={() => {
              void handleSave();
            }}
            onReset={() => {
              if (baseline) {
                setDraft(baseline);
              }
            }}
            saveLabel="Save draft"
          />
        </AdminEditorShell>
      </Tabs>

      <AdminUnsavedChangesDialog
        open={unsavedChangesGuard.dialogOpen}
        onOpenChange={unsavedChangesGuard.setDialogOpen}
        onSave={() => {
          void unsavedChangesGuard.saveAndContinue();
        }}
        onDiscard={unsavedChangesGuard.discardAndContinue}
        isSaving={isSaving || isPublishing || unsavedChangesGuard.isContinuing}
        title="Leave with unsaved homepage changes?"
        description="Save the current homepage draft before leaving, or discard these edits and continue back to the admin dashboard."
        saveLabel="Save and leave"
        discardLabel="Leave without saving"
      />

      {confirmDialog}
    </>
  );
}
