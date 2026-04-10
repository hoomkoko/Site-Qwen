'use client';

import { useCallback, useEffect, useMemo, useRef, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { categoriesApi, toursApi, locationsApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { Copy, Eye } from 'lucide-react';
import { TourAddonsBuilder } from '@/features/admin/tours/components/editor/TourAddonsBuilder';
import {
  TourBookingQuestionsBuilder,
  type TourBookingQuestion,
} from '@/features/admin/tours/components/editor/TourBookingQuestionsBuilder';
import {
  TourGuideLanguagesBuilder,
  type TourGuideInfo,
} from '@/features/admin/tours/components/editor/TourGuideLanguagesBuilder';
import {
  TourItineraryBuilder,
  type TourItineraryStop,
} from '@/features/admin/tours/components/editor/TourItineraryBuilder';
import { TourEditorLayout } from '@/features/admin/tours/components/editor/TourEditorLayout';
import {
  TourMeetingInfoBuilder,
  type TourMeetingInfo,
} from '@/features/admin/tours/components/editor/TourMeetingInfoBuilder';
import {
  categories,
  defaultState,
  type ProductState,
  sectionLabels,
  serializeProductSnapshot,
} from '@/features/admin/tours/components/editor/tour-editor-config';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  AdminMediaCollectionField,
  AdminMediaField,
  AdminListBuilder,
  AdminDurationBuilder,
  AdminLoadingState,
  AdminSlugGenerator,
  AdminRichTextEditor,
  AdminUnsavedChangesDialog,
} from '@/features/admin/shared/components';
import { useAdminUnsavedChangesGuard } from '@/features/admin/shared/hooks/use-admin-unsaved-changes-guard';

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
  const [product, setProduct] = useState<ProductState>(defaultState());

  const [availableTours, setAvailableTours] = useState<any[]>([]);
  const [availableCategories, setAvailableCategories] = useState<any[]>([]);
  const [locationsList, setLocationsList] = useState<any[]>([]);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const lastSavedSnapshotRef = useRef('');
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    if (!editId && !lastSavedSnapshotRef.current) {
      lastSavedSnapshotRef.current = serializeProductSnapshot(defaultState());
      setSaveStatus('saved');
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

          setProduct(mapped);
          lastSavedSnapshotRef.current = serializeProductSnapshot(mapped);
          setSaveStatus('saved');
        })
        .catch(() => {
          toast('Tour not found', 'error');
        });
    }
  }, [user, isAdmin, loading, initialTourId, params]);

  const updateProduct = useCallback((key: keyof ProductState, value: unknown) => {
    setProduct((prev) => ({ ...prev, [key]: value }));
    setSaveStatus('unsaved');
  }, []);

  const updateProductState = useCallback((updater: (prev: ProductState) => ProductState) => {
    setProduct((prev) => updater(prev));
    setSaveStatus('unsaved');
  }, []);

  const handleSave = useCallback(
    async (isAutosave = false) => {
      if (!product.title.trim()) {
        if (!isAutosave) toast('Tour title is required.', 'error');
        return;
      }

      try {
        setSaveStatus('saving');
        const payload = buildTourPayload(product, availableCategories, locationsList);

        let savedId: string | null = product.id;
        let savedTour: any = null;

        if (!product.id) {
          const created: any = await toursApi.create(payload);
          savedTour =
            typeof created === 'object' && created !== null && 'tour' in created
              ? created.tour
              : created;
          savedId = savedTour?.id ?? null;
        } else {
          const updated: any = await toursApi.update(product.id, payload);
          savedTour =
            typeof updated === 'object' && updated !== null && 'tour' in updated
              ? updated.tour
              : updated;
          savedId = savedTour?.id ?? product.id;
        }

        const nextProduct = {
          ...product,
          id: savedId ?? product.id,
          slug: savedTour?.slug ?? product.slug,
          status: savedTour?.status ?? product.status,
        };

        setProduct((prev) => ({
          ...prev,
          id: nextProduct.id ?? prev.id,
          slug: nextProduct.slug,
          status: nextProduct.status,
        }));
        lastSavedSnapshotRef.current = serializeProductSnapshot(nextProduct);
        setSaveStatus('saved');

        if (!isAutosave) {
          toast('Tour saved successfully!', 'success');
        }

        if (product.status === 'draft' && savedId && !product.id) {
          router.replace(adminRoutes.tour(savedId));
        }

        return savedId;
      } catch {
        setSaveStatus('unsaved');
        if (!isAutosave) toast('Failed to save tour.', 'error');
        return null;
      }
    },
    [availableCategories, locationsList, product, router]
  );

  const unsavedChangesGuard = useAdminUnsavedChangesGuard({
    isDirty: saveStatus === 'unsaved',
    onSave: async () => Boolean(await handleSave()),
  });

  const handlePublish = useCallback(async () => {
    if (!product.title.trim()) {
      toast('Tour title is required.', 'error');
      return;
    }

    try {
      setSaveStatus('saving');
      const finalStatus = 'active';
      const payload = {
        ...buildTourPayload(product, availableCategories, locationsList),
        status: finalStatus,
      };

      let savedId: string | null = product.id;
      let savedTour: any = null;

      if (!product.id) {
        const created: any = await toursApi.create(payload);
        savedTour =
          typeof created === 'object' && created !== null && 'tour' in created
            ? created.tour
            : created;
        savedId = savedTour?.id ?? null;
      } else {
        const updated: any = await toursApi.update(product.id, payload);
        savedTour =
          typeof updated === 'object' && updated !== null && 'tour' in updated
            ? updated.tour
            : updated;
        savedId = savedTour?.id ?? product.id;
      }

      const nextProduct = {
        ...product,
        id: savedId ?? product.id,
        slug: savedTour?.slug ?? product.slug,
        status: savedTour?.status ?? finalStatus,
      };

      setProduct((prev) => ({
        ...prev,
        id: nextProduct.id ?? prev.id,
        slug: nextProduct.slug,
        status: nextProduct.status,
      }));
      lastSavedSnapshotRef.current = serializeProductSnapshot(nextProduct);
      setSaveStatus('saved');
      toast('Tour published!', 'success');
      router.push(adminRoutes.tours());
    } catch {
      setSaveStatus('unsaved');
      toast('Failed to publish tour.', 'error');
    }
  }, [availableCategories, locationsList, product, router]);

  // Autosave every 30s
  useEffect(() => {
    if (saveStatus === 'unsaved' && product.id) {
      const timer = setTimeout(() => {
        void handleSave(true);
      }, 30_000);
      autosaveTimerRef.current = timer;
      return () => clearTimeout(timer);
    }
  }, [handleSave, product, saveStatus]);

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
          setProduct((prev) => ({
            ...prev,
            id: savedTour?.id ?? prev.id,
            slug: savedTour?.slug ?? prev.slug,
            status: savedTour?.status ?? prev.status,
          }));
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
  }, [handleSave, product.id, product.slug, product.title, saveStatus]);
  const linesToList = (value: string) =>
    value
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
  const listToLines = (items?: string[]) => (items ?? []).filter(Boolean).join('\n');

  const sections = [
    {
      key: 'basic',
      label: sectionLabels.basic,
      content: (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="tour-title">Title</Label>
            <Input
              id="tour-title"
              value={product.title}
              onChange={(event) => updateProduct('title', event.target.value)}
              placeholder="Bosphorus Sunset Cruise"
            />
          </div>
          <div className="space-y-2">
            <AdminSlugGenerator
              value={product.slug}
              sourceText={product.title}
              onChange={(slug) => updateProduct('slug', slug)}
              label="Slug"
              placeholder="bosphorus-sunset-cruise"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-ref">Reference code</Label>
            <Input
              id="tour-ref"
              value={product.refCode}
              onChange={(event) => updateProduct('refCode', event.target.value)}
              placeholder="SLD-001"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-category">Category</Label>
            <select
              id="tour-category"
              className="border-input bg-background h-10 w-full rounded-md border px-3 py-2 text-sm"
              value={product.category}
              onChange={(event) => updateProduct('category', event.target.value)}
            >
              {(availableCategories.length > 0 ? availableCategories : categories).map(
                (category: any) => (
                  <option key={category.id ?? category.value} value={category.id ?? category.value}>
                    {category.name ?? category.label}
                  </option>
                )
              )}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-status">Status</Label>
            <select
              id="tour-status"
              className="border-input bg-background h-10 w-full rounded-md border px-3 py-2 text-sm"
              value={product.status}
              onChange={(event) => updateProduct('status', event.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="space-y-2">
            <AdminDurationBuilder
              value={product.duration}
              onChange={(duration) => updateProduct('duration', duration)}
              label="Duration"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-pricing-type">Pricing type</Label>
            <select
              id="tour-pricing-type"
              className="border-input bg-background h-10 w-full rounded-md border px-3 py-2 text-sm"
              value={product.pricingType}
              onChange={(event) =>
                updateProduct('pricingType', event.target.value as ProductState['pricingType'])
              }
            >
              <option value="PER_PERSON">Per person</option>
              <option value="PER_HOUR">Per hour</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-base-price">Base price</Label>
            <Input
              id="tour-base-price"
              type="number"
              value={product.basePrice}
              onChange={(event) => updateProduct('basePrice', Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-adult-price">Adult price</Label>
            <Input
              id="tour-adult-price"
              type="number"
              value={product.adultPrice}
              onChange={(event) => updateProduct('adultPrice', Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-child-price">Child price</Label>
            <Input
              id="tour-child-price"
              type="number"
              value={product.childPrice}
              onChange={(event) => updateProduct('childPrice', Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-infant-price">Infant price</Label>
            <Input
              id="tour-infant-price"
              type="number"
              value={product.infantPrice}
              onChange={(event) => updateProduct('infantPrice', Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-ota-price">OTA price</Label>
            <Input
              id="tour-ota-price"
              type="number"
              value={product.otaPrice ?? 0}
              onChange={(event) => updateProduct('otaPrice', Number(event.target.value))}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'media',
      label: sectionLabels.media,
      content: (
        <div className="space-y-4">
          <AdminMediaField
            label="Cover image"
            value={product.mainImage}
            onChange={(value) => updateProduct('mainImage', value)}
            helperText="Choose the primary image used on cards, hero sections, and the PDP."
            pickerTitle="Choose tour cover image"
            pickerDescription="Select the main visual that represents this tour across the storefront."
            showUrlFallback={false}
          />
          <AdminMediaCollectionField
            label="Gallery"
            value={product.gallery}
            onChange={(gallery) => updateProduct('gallery', gallery)}
            helperText="Select multiple gallery images and keep their order aligned with the public PDP."
            pickerTitle="Choose tour gallery images"
            pickerDescription="Select and reorder the gallery images that appear in the tour detail experience."
            showUrlFallback={false}
          />
          <div className="space-y-2">
            <Label htmlFor="tour-video">Landscape video URL</Label>
            <Input
              id="tour-video"
              value={product.videoUrl}
              onChange={(event) => updateProduct('videoUrl', event.target.value)}
              placeholder="https://youtube.com/..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-vertical-video">Vertical video URL</Label>
            <Input
              id="tour-vertical-video"
              value={product.verticalVideo ?? ''}
              onChange={(event) => updateProduct('verticalVideo', event.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>
      ),
    },
    {
      key: 'description',
      label: sectionLabels.description,
      content: (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tour-short-description">Short description</Label>
            <Textarea
              id="tour-short-description"
              rows={4}
              value={product.shortDesc}
              onChange={(event) => updateProduct('shortDesc', event.target.value)}
              placeholder="Short marketing summary for cards and listings"
            />
          </div>
          <AdminRichTextEditor
            value={product.fullDesc}
            onChange={(html) => updateProduct('fullDesc', html)}
            label="Full description"
            helperText="The detailed description shown on the tour detail page. Use formatting to structure your content."
            placeholder="Write a compelling description of the tour experience..."
            showCount
          />
        </div>
      ),
    },
    {
      key: 'locations',
      label: sectionLabels.locations,
      content: (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tour-location">Primary location</Label>
            <select
              id="tour-location"
              className="border-input bg-background h-10 w-full rounded-md border px-3 py-2 text-sm"
              value={product.locations?.[0] ?? ''}
              onChange={(event) =>
                updateProduct('locations', event.target.value ? [event.target.value] : [])
              }
            >
              <option value="">No linked location</option>
              {locationsList.map((location: any) => (
                <option key={location.id ?? location.slug ?? location.name} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>
          {locationsList.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {locationsList.map((location: any) => (
                <Badge key={location.id ?? location.slug ?? location.name} variant="secondary">
                  {location.name}
                  {product.locations?.[0] === location.id ? ' • selected' : ''}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: 'highlights',
      label: sectionLabels.highlights,
      content: (
        <div className="grid gap-4 lg:grid-cols-3">
          <AdminListBuilder
            items={product.highlights}
            onChange={(items) => updateProduct('highlights', items)}
            label="Highlights"
            placeholder="e.g., Stunning Bosphorus views"
            helperText="Key selling points shown on PDP and cards"
          />
          <AdminListBuilder
            items={product.inclusions}
            onChange={(items) => updateProduct('inclusions', items)}
            label="Inclusions"
            placeholder="e.g., Free soft drinks"
            helperText="What guests receive"
          />
          <AdminListBuilder
            items={product.exclusions}
            onChange={(items) => updateProduct('exclusions', items)}
            label="Exclusions"
            placeholder="e.g., Gratuities"
            helperText="What guests do not receive"
          />
        </div>
      ),
    },
    {
      key: 'content',
      label: sectionLabels.content,
      content: (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tour-cancellation">Cancellation</Label>
              <Input
                id="tour-cancellation"
                value={product.tourContent?.aboutActivity.cancellation ?? ''}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    tourContent: {
                      ...prev.tourContent!,
                      aboutActivity: {
                        ...prev.tourContent!.aboutActivity,
                        cancellation: event.target.value,
                      },
                    },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-ticket-type">Ticket type</Label>
              <Input
                id="tour-ticket-type"
                value={product.tourContent?.aboutActivity.ticketType ?? ''}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    tourContent: {
                      ...prev.tourContent!,
                      aboutActivity: {
                        ...prev.tourContent!.aboutActivity,
                        ticketType: event.target.value,
                      },
                    },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-confirmation">Confirmation</Label>
              <Input
                id="tour-confirmation"
                value={product.tourContent?.aboutActivity.confirmation ?? ''}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    tourContent: {
                      ...prev.tourContent!,
                      aboutActivity: {
                        ...prev.tourContent!.aboutActivity,
                        confirmation: event.target.value,
                      },
                    },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-pickup-copy">Pickup summary</Label>
              <Input
                id="tour-pickup-copy"
                value={product.tourContent?.aboutActivity.pickup ?? ''}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    tourContent: {
                      ...prev.tourContent!,
                      aboutActivity: {
                        ...prev.tourContent!.aboutActivity,
                        pickup: event.target.value,
                      },
                    },
                  }))
                }
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tour-what-to-bring">What to bring</Label>
              <Textarea
                id="tour-what-to-bring"
                rows={6}
                value={listToLines(product.tourContent?.important.whatToBring)}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    tourContent: {
                      ...prev.tourContent!,
                      important: {
                        ...prev.tourContent!.important,
                        whatToBring: linesToList(event.target.value),
                      },
                    },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-know-before-go">Know before you go</Label>
              <Textarea
                id="tour-know-before-go"
                rows={6}
                value={listToLines(product.tourContent?.important.knowBeforeYouGo)}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    tourContent: {
                      ...prev.tourContent!,
                      important: {
                        ...prev.tourContent!.important,
                        knowBeforeYouGo: linesToList(event.target.value),
                      },
                    },
                  }))
                }
              />
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'rules',
      label: sectionLabels.rules,
      content: (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="tour-not-suitable">Not suitable for</Label>
            <Textarea
              id="tour-not-suitable"
              rows={6}
              value={listToLines(product.rules.notSuitable)}
              onChange={(event) =>
                updateProductState((prev) => ({
                  ...prev,
                  rules: { ...prev.rules, notSuitable: linesToList(event.target.value) },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-know-before-text">Policy notes</Label>
            <Textarea
              id="tour-know-before-text"
              rows={6}
              value={product.rules.knowBefore}
              onChange={(event) =>
                updateProductState((prev) => ({
                  ...prev,
                  rules: { ...prev.rules, knowBefore: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-pet-policy">Pet policy</Label>
            <Input
              id="tour-pet-policy"
              value={product.rules.petPolicy}
              onChange={(event) =>
                updateProductState((prev) => ({
                  ...prev,
                  rules: { ...prev.rules, petPolicy: event.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-refund-policy">Refund policy</Label>
            <Input
              id="tour-refund-policy"
              value={product.rules.refundPolicy}
              onChange={(event) =>
                updateProductState((prev) => ({
                  ...prev,
                  rules: { ...prev.rules, refundPolicy: event.target.value },
                }))
              }
            />
          </div>
        </div>
      ),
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
      content: (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tour-transport">Transport</Label>
              <Input
                id="tour-transport"
                value={product.logistics.transport}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    logistics: { ...prev.logistics, transport: event.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-guide">Guide label</Label>
              <Input
                id="tour-guide"
                value={product.logistics.guide}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    logistics: { ...prev.logistics, guide: event.target.value },
                  }))
                }
              />
            </div>
          </div>
          <TourGuideLanguagesBuilder
            value={product.guideInfo}
            onChange={(guideInfo) =>
              updateProductState((prev) => ({
                ...prev,
                guideInfo,
                logistics: {
                  ...prev.logistics,
                  guideLangs: guideInfo.supportedLangs
                    .map((language) => language.language.trim())
                    .filter(Boolean)
                    .join(', '),
                },
              }))
            }
          />
        </div>
      ),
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
      content: (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tour-important-info">Important info</Label>
            <Textarea
              id="tour-important-info"
              rows={5}
              value={listToLines(product.importantInfo)}
              onChange={(event) => updateProduct('importantInfo', linesToList(event.target.value))}
              placeholder="One important note per line"
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <TourBookingQuestionsBuilder
              value={product.bookingQuestions ?? []}
              onChange={(value) => updateProduct('bookingQuestions', value)}
            />
            <TourAddonsBuilder
              value={product.addons ?? []}
              onChange={(value) => updateProduct('addons', value)}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'operations',
      label: sectionLabels.operations,
      content: (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tour-viator-id">Viator ID</Label>
              <Input
                id="tour-viator-id"
                value={product.business.viatorId}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    business: { ...prev.business, viatorId: event.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-gyg-id">GYG ID</Label>
              <Input
                id="tour-gyg-id"
                value={product.business.gygId}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    business: { ...prev.business, gygId: event.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-comm-amir">Commission Amir</Label>
              <Input
                id="tour-comm-amir"
                value={product.business.commAmir}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    business: { ...prev.business, commAmir: event.target.value },
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-comm-aziz">Commission Aziz</Label>
              <Input
                id="tour-comm-aziz"
                value={product.business.commAziz}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    business: { ...prev.business, commAziz: event.target.value },
                  }))
                }
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-[1fr,1fr,auto]">
            <div className="space-y-2">
              <Label htmlFor="tour-custom-tag">Custom tag</Label>
              <Input
                id="tour-custom-tag"
                value={product.customTag ?? ''}
                onChange={(event) => updateProduct('customTag', event.target.value)}
                placeholder="Best seller"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-combo-ids">Combo tour IDs</Label>
              <Input
                id="tour-combo-ids"
                value={(product.comboTourIds ?? []).join(', ')}
                onChange={(event) =>
                  updateProduct(
                    'comboTourIds',
                    event.target.value
                      .split(',')
                      .map((item) => Number(item.trim()))
                      .filter((value) => Number.isFinite(value) && value > 0)
                  )
                }
                placeholder="12, 14, 27"
              />
            </div>
            <div className="flex items-end">
              <div className="flex items-center gap-3 rounded-lg border px-4 py-2">
                <span className="text-sm">Group combo</span>
                <Switch
                  checked={product.isGroupCombo ?? false}
                  onCheckedChange={(checked) => updateProduct('isGroupCombo', Boolean(checked))}
                />
              </div>
            </div>
          </div>
          <p className="text-muted-foreground text-sm">
            {availableTours.length} tours available for cross-linking and combo setup.
          </p>
        </div>
      ),
    },
    {
      key: 'visibility',
      label: sectionLabels.visibility,
      content: (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="outline">{product.status || 'draft'}</Badge>
            <Badge variant="secondary">
              {featuredCount} featured tour{featuredCount === 1 ? '' : 's'}
            </Badge>
            {product.id ? <Badge variant="outline">Tour ID: {product.id.slice(0, 8)}</Badge> : null}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="text-sm font-medium">Featured on site</p>
                <p className="text-muted-foreground text-xs">
                  Highlight this tour in homepage and merchandising surfaces.
                </p>
              </div>
              <Switch
                checked={product.isFeatured ?? false}
                onCheckedChange={(checked) => updateProduct('isFeatured', Boolean(checked))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-season-mode">Season mode</Label>
              <Input
                id="tour-season-mode"
                value={product.business.seasonMode}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    business: { ...prev.business, seasonMode: event.target.value },
                  }))
                }
              />
            </div>
          </div>
        </div>
      ),
    },
  ];
  const tourReadinessChecks = useMemo(
    () => [
      { label: 'Title', pass: product.title.trim().length > 0 },
      {
        label: 'Pricing',
        pass: Number(product.basePrice) > 0 || Number(product.adultPrice) > 0,
      },
      { label: 'Cover image', pass: product.mainImage.trim().length > 0 },
      {
        label: 'Description',
        pass: product.shortDesc.trim().length > 0 || product.fullDesc.trim().length > 0,
      },
      { label: 'Itinerary', pass: product.itinerary.length > 0 },
      {
        label: 'Meeting details',
        pass:
          Boolean(product.meetingInfo?.pickupDetails?.trim()) ||
          (product.meetingInfo?.meetingPoints.length ?? 0) > 0,
      },
    ],
    [
      product.adultPrice,
      product.basePrice,
      product.fullDesc,
      product.itinerary.length,
      product.mainImage,
      product.meetingInfo,
      product.shortDesc,
      product.title,
    ]
  );
  const passedTourChecks = tourReadinessChecks.filter((item) => item.pass).length;
  const tourReadinessScore = Math.round((passedTourChecks / tourReadinessChecks.length) * 100);
  const inspector = (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Launch snapshot</p>
            <p className="mt-1 text-xs text-slate-500">
              Critical storefront inputs for this tour draft.
            </p>
          </div>
          <Badge variant="secondary">{tourReadinessScore}% ready</Badge>
        </div>

        <div className="mt-4 space-y-3">
          {[
            ['Status', product.status || 'draft'],
            ['Category', product.category || 'Unassigned'],
            ['Base price', Number(product.basePrice) > 0 ? String(product.basePrice) : 'Missing'],
            ['Gallery', `${product.gallery.filter(Boolean).length} images`],
            ['Itinerary', `${product.itinerary.length} stops`],
            ['Options', product.id ? 'Available' : 'Save first'],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="font-medium text-slate-900">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">Readiness checklist</p>
        <div className="mt-4 space-y-2">
          {tourReadinessChecks.map((check) => (
            <div
              key={check.label}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                check.pass
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <span>{check.label}</span>
              <span>{check.pass ? 'Ready' : 'Missing'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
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
        inspector={inspector}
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
