'use client';

import { useCallback, useEffect, useRef, useState, Suspense } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useRouter, useSearchParams } from 'next/navigation';
import { categoriesApi, toursApi, locationsApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { Copy, Eye } from 'lucide-react';
import { type TourBookingQuestion } from '@/features/admin/tours/components/editor/TourBookingQuestionsBuilder';
import { type TourGuideInfo } from '@/features/admin/tours/components/editor/TourGuideLanguagesBuilder';
import {
  TourItineraryBuilder,
  type TourItineraryStop,
} from '@/features/admin/tours/components/editor/TourItineraryBuilder';
import { TourEditorLayout } from '@/features/admin/tours/components/editor/TourEditorLayout';
import {
  TourMeetingInfoBuilder,
  type TourMeetingInfo,
} from '@/features/admin/tours/components/editor/TourMeetingInfoBuilder';
import { TourEditorInspector } from '@/features/admin/tours/components/editor/panels/TourEditorInspector';
import {
  TourBasicsSection,
  TourBookingSection,
  TourContentSection,
  TourDescriptionSection,
  TourHighlightsSection,
  TourLocationsSection,
  TourLogisticsSection,
  TourMediaSection,
  TourOperationsSection,
  TourRulesSection,
  TourVisibilitySection,
} from '@/features/admin/tours/components/editor/sections/TourCoreSections';
import {
  categories,
  defaultState,
  type ProductState,
  sectionLabels,
} from '@/features/admin/tours/components/editor/tour-editor-config';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { Button } from '@/components/ui/button';
import { AdminLoadingState, AdminUnsavedChangesDialog } from '@/features/admin/shared/components';
import { useAdminUnsavedChangesGuard } from '@/features/admin/shared/hooks/use-admin-unsaved-changes-guard';
import { tourValidationSchema } from '@/features/admin/tours/components/editor/tour-schemas';

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function TourEditorPage({ initialTourId }: { initialTourId?: string | null } = {}) {
  return (
    <Suspense
      fallback={<AdminLoadingState label="Loading tour editor..." className="min-h-screen" />}
    >
      <AddTourPageContent initialTourId={initialTourId} />
    </Suspense>
  );
}

function resolveCategoryId(categoryValue: string, availableCategories: any[]) {
  if (!categoryValue) return null;

  const match = availableCategories.find(
    (category: any) =>
      category.id === categoryValue ||
      category.slug === categoryValue ||
      category.name?.toLowerCase() === categoryValue.toLowerCase()
  );

  return match?.id ?? null;
}

function resolveLocationId(locations: string[], locationsList: any[]) {
  const firstValue = locations[0];
  if (!firstValue) return null;

  const match = locationsList.find(
    (location: any) =>
      location.id === firstValue ||
      location.slug === firstValue ||
      location.name?.toLowerCase() === firstValue.toLowerCase()
  );

  return match?.id ?? null;
}

function normalizeItinerary(value: unknown): TourItineraryStop[] {
  if (!Array.isArray(value)) return [];

  return value.map((stop: any) => ({
    title: String(stop?.title || ''),
    type: String(stop?.type || 'stop'),
    description: String(stop?.description || stop?.desc || ''),
    duration: String(stop?.duration || ''),
    lat: Number(stop?.lat ?? stop?.coords?.[0] ?? 0) || 0,
    lng: Number(stop?.lng ?? stop?.coords?.[1] ?? 0) || 0,
  }));
}

function normalizeGuideInfo(value: unknown): TourGuideInfo {
  const guideInfo = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const supportedLangs = Array.isArray(guideInfo.supportedLangs) ? guideInfo.supportedLangs : [];

  return {
    hasGuides: Boolean(guideInfo.hasGuides ?? true),
    inPersonType:
      guideInfo.inPersonType === 'OFFICIAL' || guideInfo.inPersonType === 'INDEPENDENT'
        ? (guideInfo.inPersonType as TourGuideInfo['inPersonType'])
        : 'NONE',
    supportedLangs:
      supportedLangs.length > 0
        ? supportedLangs.map((language: any) => ({
            language: String(language?.language || ''),
            inPerson: Boolean(language?.inPerson),
            audio: Boolean(language?.audio),
            written: Boolean(language?.written),
          }))
        : [{ language: 'English', inPerson: true, audio: true, written: false }],
  };
}

function normalizeMeetingInfo(value: unknown): TourMeetingInfo {
  const meetingInfo = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const meetingPoints = Array.isArray(meetingInfo.meetingPoints) ? meetingInfo.meetingPoints : [];

  return {
    meetingType:
      meetingInfo.meetingType === 'MEET_AT_POINT' || meetingInfo.meetingType === 'MEET_OR_PICKUP'
        ? (meetingInfo.meetingType as TourMeetingInfo['meetingType'])
        : 'PICKUP_ONLY',
    pickupGeneralAreas: Boolean(meetingInfo.pickupGeneralAreas),
    pickupSpecificLocs: Array.isArray(meetingInfo.pickupSpecificLocs)
      ? meetingInfo.pickupSpecificLocs.map((item) => String(item))
      : [],
    allowCustomPickup: Boolean(meetingInfo.allowCustomPickup),
    pickupStartValue: Number(meetingInfo.pickupStartValue ?? 0) || 0,
    pickupStartUnit: meetingInfo.pickupStartUnit === 'hours' ? 'hours' : 'minutes',
    pickupDetails: String(meetingInfo.pickupDetails || ''),
    meetingPoints: meetingPoints.map((point: any) => ({
      address: String(point?.address || ''),
      instructions: String(point?.instructions || ''),
      lat: Number(point?.lat ?? 0) || 0,
      lng: Number(point?.lng ?? 0) || 0,
      mapUrl: point?.mapUrl ? String(point.mapUrl) : '',
    })),
    endAtMeetingPoint: Boolean(meetingInfo.endAtMeetingPoint ?? true),
  };
}

function normalizeBookingQuestions(value: unknown): TourBookingQuestion[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((question: any) =>
      typeof question === 'string'
        ? { question, required: true }
        : {
            question: String(question?.question || ''),
            required: Boolean(question?.required),
          }
    )
    .filter((question) => question.question.trim().length > 0);
}

function normalizeAddons(value: unknown): NonNullable<ProductState['addons']> {
  if (!Array.isArray(value)) return [];

  return value
    .map((addon: any) => ({
      label: String(addon?.label || ''),
      price: Number(addon?.price ?? 0) || 0,
      perPerson: Boolean(addon?.perPerson),
    }))
    .filter((addon) => addon.label.trim().length > 0);
}

function buildTourPayload(
  product: ProductState,
  availableCategories: any[],
  locationsList: any[]
): Record<string, unknown> {
  return {
    id: product.id || undefined,
    title: product.title.trim(),
    slug: product.slug.trim() || undefined,
    status: product.status,
    subtitle: product.shortDesc.trim() || null,
    description: product.fullDesc.trim() || product.shortDesc.trim() || null,
    price: Number(product.basePrice) || 0,
    durationText: product.duration.trim() || null,
    pricingType: product.pricingType,
    basePriceDiscount: Number(product.basePriceDiscount) || 0,
    adultPrice: Number(product.adultPrice) || 0,
    adultDiscount: Number(product.adultDiscount) || 0,
    childPrice: Number(product.childPrice) || 0,
    childDiscount: Number(product.childDiscount) || 0,
    infantPrice: Number(product.infantPrice) || 0,
    infantDiscount: Number(product.infantDiscount) || 0,
    videoUrl: product.videoUrl.trim() || null,
    verticalVideo: product.verticalVideo?.trim() || null,
    mainImage: product.mainImage.trim() || null,
    gallery: (product.gallery ?? []).filter(Boolean),
    highlights: (product.highlights ?? []).filter(Boolean),
    includes: (product.inclusions ?? []).filter(Boolean),
    excludes: (product.exclusions ?? []).filter(Boolean),
    itinerary: product.itinerary ?? [],
    guideInfo: product.guideInfo ?? null,
    meetingInfo: product.meetingInfo ?? null,
    otaPrice: Number(product.otaPrice ?? 0) || 0,
    importantInfo: (product.importantInfo ?? []).filter(Boolean),
    bookingQuestions: product.bookingQuestions ?? [],
    addons: product.addons ?? [],
    tourContent: product.tourContent ?? null,
    customTag: product.customTag?.trim() || null,
    isFeatured: Boolean(product.isFeatured),
    isGroupPackage: Boolean(product.isGroupCombo),
    packageTourIds: (product.comboTourIds ?? []).map((value) => String(value)),
    categoryId: resolveCategoryId(product.category, availableCategories),
    locationId: resolveLocationId(product.locations ?? [], locationsList),
  };
}

function AddTourPageContent({ initialTourId }: { initialTourId?: string | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAdmin, loading } = useAuth();
  const [availableTours, setAvailableTours] = useState<any[]>([]);
  const [availableCategories, setAvailableCategories] = useState<any[]>([]);
  const [locationsList, setLocationsList] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const form = useForm<ProductState>({
    resolver: zodResolver(tourValidationSchema) as any,
    defaultValues: defaultState(),
    mode: 'onBlur',
  });
  const product = (useWatch({ control: form.control }) as ProductState) ?? defaultState();
  const saveStatus = isSaving ? 'saving' : form.formState.isDirty ? 'unsaved' : 'saved';

  const currentSavedTour = availableTours.find((t: any) => t.id === product.id);
  const featuredCount =
    availableTours.filter((t: any) => t.isFeatured).length +
    ((product.isFeatured ? 1 : 0) - (currentSavedTour?.isFeatured ? 1 : 0));

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) return;

    // Load reference data
    Promise.all([
      toursApi.list({ limit: '1000', page: '1' }).catch(() => ({ tours: [] })),
      categoriesApi.list().catch(() => []),
      locationsApi.list().catch(() => []),
    ]).then(([toursRes, categoriesRes, locsRes]) => {
      setAvailableTours(toursRes?.tours ?? toursRes ?? []);
      setAvailableCategories(Array.isArray(categoriesRes) ? categoriesRes : []);
      setLocationsList(Array.isArray(locsRes) ? locsRes : (locsRes.locations ?? []));
    });

    const editId = initialTourId ?? params.get('id');
    if (!editId) {
      form.reset(defaultState());
      return;
    }

    if (editId) {
      toursApi
        .get(editId)
        .then((tourData: any) => {
          const tour: any =
            typeof tourData === 'object' && tourData !== null && 'tour' in tourData
              ? tourData.tour
              : tourData;

          if (!tour) {
            toast('Tour not found', 'error');
            return;
          }

          const mapped: ProductState = {
            id: tour.id ?? null,
            status: tour.status ?? 'draft',
            title: tour.title ?? '',
            slug: tour.slug ?? '',
            refCode: tour.refCode ?? '',
            category:
              (typeof tour.category === 'object' && tour.category !== null
                ? (tour.category.id ?? tour.category.slug ?? '')
                : tour.category) ?? '',
            basePrice: Number(tour.basePrice ?? tour.price ?? 0),
            duration: tour.durationText ?? tour.duration ?? '',
            pricingType: tour.pricingType ?? 'PER_PERSON',
            basePriceDiscount: Number(tour.basePriceDiscount ?? 0),
            adultPrice: Number(tour.adultPrice ?? 0),
            adultDiscount: Number(tour.adultDiscount ?? 0),
            childPrice: Number(tour.childPrice ?? 0),
            childDiscount: Number(tour.childDiscount ?? 0),
            infantPrice: Number(tour.infantPrice ?? 0),
            infantDiscount: Number(tour.infantDiscount ?? 0),
            shortDesc: tour.subtitle ?? tour.shortDesc ?? '',
            fullDesc: tour.fullDesc ?? tour.description ?? '',
            videoUrl: tour.videoUrl ?? '',
            verticalVideo: tour.verticalVideo ?? '',
            mainImage: tour.mainImage ?? tour.image ?? '',
            gallery: Array.isArray(tour.gallery) ? tour.gallery : [],
            locations:
              typeof tour.location === 'object' && tour.location !== null
                ? [tour.location.id ?? tour.location.slug ?? tour.location.name].filter(Boolean)
                : typeof tour.location === 'string'
                  ? [tour.location]
                  : [],
            highlights: Array.isArray(tour.highlights) ? tour.highlights : [''],
            inclusions: Array.isArray(tour.inclusions ?? tour.includes)
              ? (tour.inclusions ?? tour.includes)
              : [''],
            exclusions: Array.isArray(tour.exclusions ?? tour.excludes)
              ? (tour.exclusions ?? tour.excludes)
              : [''],
            rules: {
              notSuitable: Array.isArray(tour.rules?.notSuitable) ? tour.rules.notSuitable : [],
              petPolicy: tour.rules?.petPolicy ?? 'Not Allowed',
              refundPolicy: tour.rules?.refundPolicy ?? 'Free Cancellation up to 24h',
              knowBefore: tour.rules?.knowBefore ?? '',
            },
            itinerary: normalizeItinerary(tour.itinerary),
            logistics: {
              transport: tour.logistics?.transport ?? 'Boat',
              guide: tour.logistics?.guide ?? 'Live Guide',
              guideLangs: Array.isArray(tour.guideInfo?.supportedLangs)
                ? tour.guideInfo.supportedLangs
                    .map((language: any) => String(language?.language || '').trim())
                    .filter(Boolean)
                    .join(', ')
                : (tour.logistics?.guideLangs ?? 'English, Turkish'),
            },
            business: {
              commAmir: tour.business?.commAmir ?? '',
              commAziz: tour.business?.commAziz ?? '',
              viatorId: tour.business?.viatorId ?? '',
              gygId: tour.business?.gygId ?? '',
              seasonMode: tour.business?.seasonMode ?? 'year-round',
            },
            isGroupCombo: tour.isGroupPackage ?? tour.isGroupCombo ?? false,
            comboTourIds: Array.isArray(tour.packageTourIds ?? tour.comboTourIds)
              ? (tour.packageTourIds ?? tour.comboTourIds)
                  .map((value: unknown) => Number(value))
                  .filter((value: number) => Number.isFinite(value) && value > 0)
              : [],
            isFeatured: tour.isFeatured ?? false,
            customTag: tour.customTag ?? '',
            guideInfo: normalizeGuideInfo(tour.guideInfo),
            meetingInfo: normalizeMeetingInfo(tour.meetingInfo),
            otaPrice: Number(tour.otaPrice ?? 0),
            importantInfo: Array.isArray(tour.importantInfo) ? tour.importantInfo : [''],
            bookingQuestions: normalizeBookingQuestions(tour.bookingQuestions),
            addons: normalizeAddons(tour.addons),
            tourContent: tour.tourContent ?? {
              aboutActivity: {
                cancellation: 'Free cancellation',
                ticketType: 'Mobile ticket',
                confirmation: 'Instant confirmation',
                pickup: '',
                accessibility: '',
              },
              important: {
                whatToBring: [''],
                notAllowed: [''],
                notSuitableFor: [''],
                knowBeforeYouGo: [''],
              },
            },
          };

          form.reset(mapped);
        })
        .catch(() => {
          toast('Tour not found', 'error');
        });
    }
  }, [form, user, isAdmin, loading, initialTourId, params]);

  const updateProduct = useCallback(
    (key: keyof ProductState, value: unknown) => {
      form.setValue(key as never, value as never, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    },
    [form]
  );

  const updateProductState = useCallback(
    (updater: (prev: ProductState) => ProductState) => {
      const current = form.getValues();
      const next = updater(current);

      (Object.keys(next) as Array<keyof ProductState>).forEach((key) => {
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

  const handleSave = useCallback(
    async (isAutosave = false) => {
      const isValid = await form.trigger();
      if (!isValid) {
        if (!isAutosave) toast('Review the tour validation summary before saving.', 'error');
        return;
      }

      try {
        setIsSaving(true);
        const currentProduct = form.getValues();
        const payload = buildTourPayload(currentProduct, availableCategories, locationsList);

        let savedId: string | null = currentProduct.id;
        let savedTour: any = null;

        if (!currentProduct.id) {
          const created: any = await toursApi.create(payload);
          savedTour =
            typeof created === 'object' && created !== null && 'tour' in created
              ? created.tour
              : created;
          savedId = savedTour?.id ?? null;
        } else {
          const updated: any = await toursApi.update(currentProduct.id, payload);
          savedTour =
            typeof updated === 'object' && updated !== null && 'tour' in updated
              ? updated.tour
              : updated;
          savedId = savedTour?.id ?? currentProduct.id;
        }

        const nextProduct = {
          ...currentProduct,
          id: savedId ?? currentProduct.id,
          slug: savedTour?.slug ?? currentProduct.slug,
          status: savedTour?.status ?? currentProduct.status,
        };

        form.reset(nextProduct);

        if (!isAutosave) {
          toast('Tour saved successfully!', 'success');
        }

        if (currentProduct.status === 'draft' && savedId && !currentProduct.id) {
          router.replace(adminRoutes.tour(savedId));
        }

        return savedId;
      } catch {
        if (!isAutosave) toast('Failed to save tour.', 'error');
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [availableCategories, form, locationsList, router]
  );

  const unsavedChangesGuard = useAdminUnsavedChangesGuard({
    isDirty: form.formState.isDirty,
    onSave: async () => Boolean(await handleSave()),
  });

  const handlePublish = useCallback(async () => {
    const isValid = await form.trigger();
    if (!isValid) {
      toast('Review the tour validation summary before publishing.', 'error');
      return;
    }

    try {
      setIsSaving(true);
      const currentProduct = form.getValues();
      const finalStatus = 'active';
      const payload = {
        ...buildTourPayload(currentProduct, availableCategories, locationsList),
        status: finalStatus,
      };

      let savedId: string | null = currentProduct.id;
      let savedTour: any = null;

      if (!currentProduct.id) {
        const created: any = await toursApi.create(payload);
        savedTour =
          typeof created === 'object' && created !== null && 'tour' in created
            ? created.tour
            : created;
        savedId = savedTour?.id ?? null;
      } else {
        const updated: any = await toursApi.update(currentProduct.id, payload);
        savedTour =
          typeof updated === 'object' && updated !== null && 'tour' in updated
            ? updated.tour
            : updated;
        savedId = savedTour?.id ?? currentProduct.id;
      }

      const nextProduct = {
        ...currentProduct,
        id: savedId ?? currentProduct.id,
        slug: savedTour?.slug ?? currentProduct.slug,
        status: savedTour?.status ?? finalStatus,
      };

      form.reset(nextProduct);
      toast('Tour published!', 'success');
      router.push(adminRoutes.tours());
    } catch {
      toast('Failed to publish tour.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [availableCategories, form, locationsList, router]);

  // Autosave every 30s
  useEffect(() => {
    if (form.formState.isDirty && product.id) {
      const timer = setTimeout(() => {
        void handleSave(true);
      }, 30_000);
      autosaveTimerRef.current = timer;
      return () => clearTimeout(timer);
    }
  }, [form.formState.isDirty, handleSave, product.id]);

  const handleClone = useCallback(async () => {
    if (!product.id) return;
    try {
      const original = await toursApi.get(product.id);
      const tour =
        typeof original === 'object' && original !== null && 'tour' in original
          ? original.tour
          : original;
      if (!tour?.id) throw new Error('Tour not found');
      const cloneSource = { ...tour };
      delete cloneSource.id;
      delete cloneSource.createdAt;
      delete cloneSource.updatedAt;
      delete cloneSource.slug;
      await toursApi.create({ ...cloneSource, title: tour.title + ' (Copy)' });
      toast('Tour cloned!', 'success');
      router.push(adminRoutes.tours());
    } catch {
      toast('Failed to clone tour', 'error');
    }
  }, [product.id, router]);

  const handleBack = () => {
    unsavedChangesGuard.requestTransition(() => router.push(adminRoutes.tours()));
  };

  const handlePreview = useCallback(async () => {
    if (saveStatus === 'saving') {
      return;
    }

    if (!product.title.trim()) {
      toast('Tour title is required before previewing.', 'error');
      return;
    }

    const previewWindow = window.open('', '_blank', 'noopener,noreferrer');
    let previewSlug = product.slug.trim();

    if (saveStatus === 'unsaved' || !product.id || !previewSlug) {
      const savedId = await handleSave();
      if (!savedId) {
        previewWindow?.close();
        return;
      }

      try {
        const response: any = await toursApi.get(savedId);
        const savedTour =
          typeof response === 'object' && response !== null && 'tour' in response
            ? response.tour
            : response;

        previewSlug = savedTour?.slug ?? previewSlug;

        if (savedTour?.id || savedTour?.slug || savedTour?.status) {
          form.reset({
            ...form.getValues(),
            id: savedTour?.id ?? form.getValues().id,
            slug: savedTour?.slug ?? form.getValues().slug,
            status: savedTour?.status ?? form.getValues().status,
          });
        }
      } catch {
        previewWindow?.close();
        toast('Save the tour once more before previewing.', 'error');
        return;
      }
    }

    if (!previewSlug) {
      previewWindow?.close();
      toast('Save the tour once more after the slug is generated to preview it.', 'error');
      return;
    }

    if (previewWindow) {
      previewWindow.location.href = `/tours/${previewSlug}`;
      return;
    }

    window.open(`/tours/${previewSlug}`, '_blank', 'noopener,noreferrer');
  }, [form, handleSave, product.id, product.slug, product.title, saveStatus]);
  const sections = [
    {
      key: 'basic',
      label: sectionLabels.basic,
      content: (
        <TourBasicsSection
          availableCategories={availableCategories}
          fallbackCategories={categories}
          onChange={updateProduct}
          product={product}
          validationErrors={form.formState.errors}
        />
      ),
    },
    {
      key: 'media',
      label: sectionLabels.media,
      content: <TourMediaSection onChange={updateProduct} product={product} />,
    },
    {
      key: 'description',
      label: sectionLabels.description,
      content: <TourDescriptionSection onChange={updateProduct} product={product} />,
    },
    {
      key: 'locations',
      label: sectionLabels.locations,
      content: (
        <TourLocationsSection
          locationsList={locationsList}
          onChange={updateProduct}
          product={product}
        />
      ),
    },
    {
      key: 'highlights',
      label: sectionLabels.highlights,
      content: <TourHighlightsSection onChange={updateProduct} product={product} />,
    },
    {
      key: 'content',
      label: sectionLabels.content,
      content: <TourContentSection onChangeState={updateProductState} product={product} />,
    },
    {
      key: 'rules',
      label: sectionLabels.rules,
      content: <TourRulesSection onChangeState={updateProductState} product={product} />,
    },
    {
      key: 'itinerary',
      label: sectionLabels.itinerary,
      content: (
        <TourItineraryBuilder
          value={product.itinerary ?? []}
          onChange={(value) => updateProduct('itinerary', value)}
        />
      ),
    },
    {
      key: 'logistics',
      label: sectionLabels.logistics,
      content: <TourLogisticsSection onChangeState={updateProductState} product={product} />,
    },
    {
      key: 'meeting',
      label: sectionLabels.meeting,
      content: (
        <TourMeetingInfoBuilder
          value={product.meetingInfo}
          onChange={(meetingInfo) => updateProduct('meetingInfo', meetingInfo)}
        />
      ),
    },
    {
      key: 'booking',
      label: sectionLabels.booking,
      content: <TourBookingSection onChange={updateProduct} product={product} />,
    },
    {
      key: 'operations',
      label: sectionLabels.operations,
      content: (
        <TourOperationsSection
          availableToursCount={availableTours.length}
          onChange={updateProduct}
          onChangeState={updateProductState}
          product={product}
        />
      ),
    },
    {
      key: 'visibility',
      label: sectionLabels.visibility,
      content: (
        <TourVisibilitySection
          featuredCount={featuredCount}
          onChange={updateProduct}
          onChangeState={updateProductState}
          product={product}
        />
      ),
    },
  ];
  const footer = (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p className="text-sm font-semibold text-slate-900">Keep the tour release-ready.</p>
        <p className="text-sm text-slate-500">
          Save the draft before previewing, publishing, or switching back to the list.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => void handlePreview()}>
          <Eye className="mr-1 size-3.5" />
          Preview
        </Button>
        <Button size="sm" onClick={() => void handleSave()} disabled={saveStatus === 'saving'}>
          {saveStatus === 'saving' ? 'Saving...' : 'Save tour'}
        </Button>
        <Button variant="outline" size="sm" onClick={handlePublish}>
          Publish
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <TourEditorLayout
        title={product.title || 'New Tour'}
        subtitle={product.id ? `Editing tour ${product.id.slice(0, 8)}` : 'Creating a new tour'}
        sections={sections}
        saveStatus={saveStatus}
        onBack={handleBack}
        onSave={() => void handleSave()}
        onPreview={() => void handlePreview()}
        hasTourOptions={!!product.id}
        tourOptionsHref={product.id ? adminRoutes.tourOptions(product.id) : undefined}
        inspector={<TourEditorInspector featuredCount={featuredCount} product={product} />}
        footer={footer}
        actions={
          <>
            {product.id && (
              <Button variant="outline" size="sm" onClick={() => void handleClone()}>
                <Copy className="mr-1 size-3.5" />
                Clone
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handlePublish}>
              <Eye className="mr-1 size-3.5" />
              Publish
            </Button>
          </>
        }
      />

      <AdminUnsavedChangesDialog
        open={unsavedChangesGuard.dialogOpen}
        onOpenChange={unsavedChangesGuard.setDialogOpen}
        onSave={() => {
          void unsavedChangesGuard.saveAndContinue();
        }}
        onDiscard={unsavedChangesGuard.discardAndContinue}
        isSaving={saveStatus === 'saving' || unsavedChangesGuard.isContinuing}
        title="Leave with unsaved tour changes?"
        description="Save the current tour draft before leaving, or discard these edits and continue back to the tour list."
        saveLabel="Save and leave"
        discardLabel="Leave without saving"
      />
    </>
  );
}
