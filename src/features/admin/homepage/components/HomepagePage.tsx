'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { type Resolver, useForm, useWatch } from 'react-hook-form';
import { Eye, Save, Sparkles, Star, Trophy } from 'lucide-react';
import { z } from 'zod';

import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { adminApi, toursApi, type AdminHomepageDocument } from '@/lib/api-client';
import {
  AdminDiffPreview,
  AdminEditorShell,
  AdminErrorState,
  AdminLoadingState,
  AdminStatsStrip,
  AdminStickySaveBar,
  AdminUnsavedChangesDialog,
} from '@/features/admin/shared/components';
import { useAdminUnsavedChangesGuard } from '@/features/admin/shared/hooks/use-admin-unsaved-changes-guard';
import { evaluateHomepageCompleteness } from '@/features/admin/shared/lib/entity-completeness';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { hasAdminCapability } from '@/features/admin/shared/utils/permissions';
import { evaluateHomepageReadiness } from '@/features/admin/homepage/lib/homepage-readiness';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useHomepageQuery } from '@/features/admin/homepage/queries';
import { useAuth } from '@/context/AuthContext';
import type { HomepageDraft } from '@/features/admin/homepage/components/homepage-editor-types';
import { HomepageEditorSections } from '@/features/admin/homepage/components/HomepageEditorSections';
import { HomepageInspectorPanel } from '@/features/admin/homepage/components/HomepageInspectorPanel';

const homepageDraftSchema = z
  .object({
    hero: z.object({
      title: z.string().min(1, 'Hero title is required.'),
      subtitle: z.string().min(1, 'Hero subtitle is required.'),
      imageMode: z.enum(['category', 'custom']),
      galleryCategory: z.string().default(''),
      imageUrls: z.array(z.string().min(1)).default([]),
      metaTitle: z.string().max(70, 'Meta title should stay under 70 characters.').optional(),
      metaDescription: z
        .string()
        .max(170, 'Meta description should stay under 170 characters.')
        .optional(),
      previewState: z.enum(['draft', 'live']).optional(),
    }),
    featuredTourIds: z.array(z.string()).default([]),
    featuredReviewIds: z.array(z.string()).default([]),
    destinationOrderIds: z.array(z.string()).default([]),
    visibleDestinationIds: z.array(z.string()).default([]),
  })
  .superRefine((value, ctx) => {
    if (value.hero.imageMode === 'category' && !value.hero.galleryCategory.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hero', 'galleryCategory'],
        message: 'Gallery category is required in category mode.',
      });
    }

    if (
      value.hero.imageMode === 'custom' &&
      value.hero.imageUrls.filter((entry) => entry.trim().length > 0).length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hero', 'imageUrls'],
        message: 'Add at least one curated image when using custom hero media.',
      });
    }
  });

function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function createEmptyHomepageDraft(): HomepageDraft {
  return {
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
  };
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

export default function HomepagePage() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const homepageQuery = useHomepageQuery();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const [activeTab, setActiveTab] = useState('hero');
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [rollbackVersionId, setRollbackVersionId] = useState<string | null>(null);
  const homepageDraftResolver = zodResolver(
    homepageDraftSchema
  ) as unknown as Resolver<HomepageDraft>;
  const form = useForm<HomepageDraft>({
    resolver: homepageDraftResolver,
    defaultValues: createEmptyHomepageDraft(),
    mode: 'onBlur',
  });
  const draft =
    (useWatch({ control: form.control }) as HomepageDraft) ?? createEmptyHomepageDraft();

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
    form.reset(nextDraft);
  }, [form, homepageQuery.data]);

  const updateDraftState = useCallback(
    (updater: (current: HomepageDraft) => HomepageDraft) => {
      const current = form.getValues();
      const next = updater(current);

      (Object.keys(next) as Array<keyof HomepageDraft>).forEach((key) => {
        if (next[key] !== current[key]) {
          form.setValue(key as never, next[key] as never, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
          });
        }
      });
    },
    [form]
  );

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
    const tourMap = new Map(allTours.map((tour) => [tour.id, tour]));
    return draft.featuredTourIds.map((id) => tourMap.get(id)).filter(isDefined);
  }, [allTours, draft]);

  const orderedFeaturedReviews = useMemo(() => {
    const reviewMap = new Map(allReviews.map((review) => [review.id, review]));
    return draft.featuredReviewIds.map((id) => reviewMap.get(id)).filter(isDefined);
  }, [allReviews, draft]);

  const orderedDestinations = useMemo(() => {
    const destinationSource = homepageQuery.data?.draft ?? homepageQuery.data;

    if (!destinationSource) {
      return [];
    }

    const destinationMap = new Map(
      destinationSource.destinations.map((destination) => [destination.id, destination])
    );

    return draft.destinationOrderIds.map((id) => destinationMap.get(id)).filter(isDefined);
  }, [draft, homepageQuery.data]);

  const isDirty = form.formState.isDirty;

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
    const isValid = await form.trigger();
    if (!isValid) {
      toast('Review the homepage validation summary before saving.', 'error');
      return false;
    }

    setIsSaving(true);

    try {
      const currentDraft = form.getValues();
      await adminApi.updateHomepage(buildHomepagePayload(currentDraft));

      form.reset(currentDraft);
      toast('Homepage draft saved.', 'success');
      await refreshHomepage();
      return true;
    } catch {
      toast('Failed to save homepage draft.', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [form, refreshHomepage]);

  const unsavedChangesGuard = useAdminUnsavedChangesGuard({
    isDirty,
    onSave: handleSave,
  });

  const shellSaveStatus = isSaving || isPublishing ? 'saving' : isDirty ? 'unsaved' : 'saved';

  const handlePublish = useCallback(async () => {
    const isValid = await form.trigger();
    if (!isValid) {
      toast('Review the homepage validation summary before publishing.', 'error');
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
      const currentDraft = form.getValues();
      if (isDirty) {
        await adminApi.updateHomepage(buildHomepagePayload(currentDraft));
        form.reset(currentDraft);
      }

      await adminApi.publishHomepage();
      toast('Homepage changes published.', 'success');
      await refreshHomepage();
    } catch {
      toast('Failed to publish homepage changes.', 'error');
    } finally {
      setIsPublishing(false);
    }
  }, [form, isDirty, readiness.sections, refreshHomepage]);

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
          inspector={
            <HomepageInspectorPanel
              canReadAudit={canReadAudit}
              draftCounts={{
                featuredTours: draft.featuredTourIds.length,
                featuredReviews: draft.featuredReviewIds.length,
                visibleDestinations: draft.visibleDestinationIds.length,
              }}
              homepageCompleteness={homepageCompleteness}
              readiness={readiness}
            />
          }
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

          <HomepageEditorSections
            allReviews={allReviews}
            allTours={allTours}
            draft={draft}
            formErrors={form.formState.errors}
            orderedDestinations={orderedDestinations}
            orderedFeaturedReviews={orderedFeaturedReviews}
            orderedFeaturedTours={orderedFeaturedTours}
            readiness={readiness}
            rollbackVersionId={rollbackVersionId}
            versionHistory={versionHistory}
            onOpenSection={setActiveTab}
            onRollback={(versionId) => {
              void handleRollback(versionId);
            }}
            setHeroImageMode={(mode) =>
              updateDraftState((current) => ({
                ...current,
                hero: { ...current.hero, imageMode: mode },
              }))
            }
            toggleFeaturedTour={(tourId, checked) =>
              updateDraftState((current) => ({
                ...current,
                featuredTourIds: checked
                  ? [...current.featuredTourIds, tourId]
                  : current.featuredTourIds.filter((id) => id !== tourId),
              }))
            }
            toggleFeaturedReview={(reviewId, checked) =>
              updateDraftState((current) => ({
                ...current,
                featuredReviewIds: checked
                  ? [...current.featuredReviewIds, reviewId]
                  : current.featuredReviewIds.filter((id) => id !== reviewId),
              }))
            }
            toggleDestinationVisibility={(destinationId) =>
              updateDraftState((current) => ({
                ...current,
                visibleDestinationIds: current.visibleDestinationIds.includes(destinationId)
                  ? current.visibleDestinationIds.filter((id) => id !== destinationId)
                  : [...current.visibleDestinationIds, destinationId],
              }))
            }
            onMoveFeaturedTour={(tourId, direction) =>
              updateDraftState((current) => ({
                ...current,
                featuredTourIds: moveId(current.featuredTourIds, tourId, direction),
              }))
            }
            onMoveFeaturedReview={(reviewId, direction) =>
              updateDraftState((current) => ({
                ...current,
                featuredReviewIds: moveId(current.featuredReviewIds, reviewId, direction),
              }))
            }
            onMoveDestination={(destinationId, direction) =>
              updateDraftState((current) => ({
                ...current,
                destinationOrderIds: moveId(current.destinationOrderIds, destinationId, direction),
              }))
            }
            updateDraftState={updateDraftState}
          />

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
              if (homepageQuery.data) {
                form.reset(buildDraft(homepageQuery.data.draft ?? homepageQuery.data));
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
