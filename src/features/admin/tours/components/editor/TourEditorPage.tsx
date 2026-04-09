'use client';

import { useCallback, useEffect, useRef, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { toursApi, locationsApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { Copy, Eye } from 'lucide-react';
import { TourEditorLayout } from '@/features/admin/tours/components/editor/TourEditorLayout';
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

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function TourEditorPage({ initialTourId }: { initialTourId?: string | null } = {}) {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
          }}
        >
          Loading...
        </div>
      }
    >
      <AddTourPageContent initialTourId={initialTourId} />
    </Suspense>
  );
}

function AddTourPageContent({ initialTourId }: { initialTourId?: string | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAdmin, loading } = useAuth();
  const [product, setProduct] = useState<ProductState>(defaultState());

  const [availableTours, setAvailableTours] = useState<any[]>([]);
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
      locationsApi.list().catch(() => []),
    ]).then(([toursRes, locsRes]) => {
      setAvailableTours(toursRes?.tours ?? toursRes ?? []);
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
            category: tour.category ?? 'yacht',
            basePrice: Number(tour.basePrice ?? tour.price ?? 0),
            duration: tour.duration ?? '',
            pricingType: tour.pricingType ?? 'PER_PERSON',
            basePriceDiscount: Number(tour.basePriceDiscount ?? 0),
            adultPrice: Number(tour.adultPrice ?? 0),
            adultDiscount: Number(tour.adultDiscount ?? 0),
            childPrice: Number(tour.childPrice ?? 0),
            childDiscount: Number(tour.childDiscount ?? 0),
            infantPrice: Number(tour.infantPrice ?? 0),
            infantDiscount: Number(tour.infantDiscount ?? 0),
            shortDesc: tour.shortDesc ?? '',
            fullDesc: tour.fullDesc ?? '',
            videoUrl: tour.videoUrl ?? '',
            verticalVideo: tour.verticalVideo ?? '',
            mainImage: tour.mainImage ?? tour.image ?? '',
            gallery: Array.isArray(tour.gallery) ? tour.gallery : [],
            locations: Array.isArray(tour.locations) ? tour.locations : [],
            highlights: Array.isArray(tour.highlights) ? tour.highlights : [''],
            inclusions: Array.isArray(tour.inclusions) ? tour.inclusions : [''],
            exclusions: Array.isArray(tour.exclusions) ? tour.exclusions : [''],
            rules: {
              notSuitable: Array.isArray(tour.rules?.notSuitable) ? tour.rules.notSuitable : [],
              petPolicy: tour.rules?.petPolicy ?? 'Not Allowed',
              refundPolicy: tour.rules?.refundPolicy ?? 'Free Cancellation up to 24h',
              knowBefore: tour.rules?.knowBefore ?? '',
            },
            itinerary: Array.isArray(tour.itinerary) ? tour.itinerary : [],
            logistics: {
              transport: tour.logistics?.transport ?? 'Boat',
              guide: tour.logistics?.guide ?? 'Live Guide',
              guideLangs: tour.logistics?.guideLangs ?? 'English, Turkish',
            },
            business: {
              commAmir: tour.business?.commAmir ?? '',
              commAziz: tour.business?.commAziz ?? '',
              viatorId: tour.business?.viatorId ?? '',
              gygId: tour.business?.gygId ?? '',
              seasonMode: tour.business?.seasonMode ?? 'year-round',
            },
            isGroupCombo: tour.isGroupCombo ?? false,
            comboTourIds: Array.isArray(tour.comboTourIds) ? tour.comboTourIds : [],
            isFeatured: tour.isFeatured ?? false,
            customTag: tour.customTag ?? '',
            guideInfo: tour.guideInfo ?? {
              hasGuides: true,
              inPersonType: 'NONE',
              supportedLangs: [
                { language: 'English', inPerson: true, audio: true, written: false },
              ],
            },
            meetingInfo: tour.meetingInfo ?? {
              meetingType: 'PICKUP_ONLY',
              pickupGeneralAreas: false,
              pickupSpecificLocs: [],
              allowCustomPickup: false,
              pickupStartValue: 0,
              pickupStartUnit: 'minutes',
              pickupDetails: '',
              meetingPoints: [],
              endAtMeetingPoint: true,
            },
            otaPrice: Number(tour.otaPrice ?? 0),
            importantInfo: Array.isArray(tour.importantInfo) ? tour.importantInfo : [''],
            bookingQuestions: Array.isArray(tour.bookingQuestions) ? tour.bookingQuestions : [],
            addons: Array.isArray(tour.addons) ? tour.addons : [],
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
        const payload = { ...product, id: product.id || undefined } as Record<string, unknown>;

        let savedId: string | null = product.id;

        if (!product.id) {
          const created: any = await toursApi.create(payload);
          const newTour =
            typeof created === 'object' && created !== null && 'tour' in created
              ? created.tour
              : created;
          savedId = newTour?.id ?? null;
          setProduct((prev) => ({ ...prev, id: savedId ?? prev.id }));
        } else {
          await toursApi.update(product.id, payload);
        }

        lastSavedSnapshotRef.current = serializeProductSnapshot(product);
        setSaveStatus('saved');

        if (!isAutosave) {
          toast('Tour saved successfully!', 'success');
        }

        if (product.status === 'draft' && savedId) {
          router.replace(adminRoutes.tour(savedId));
        }

        return savedId;
      } catch {
        setSaveStatus('unsaved');
        if (!isAutosave) toast('Failed to save tour.', 'error');
        return null;
      }
    },
    [product, router]
  );

  const handlePublish = useCallback(async () => {
    if (!product.title.trim()) {
      toast('Tour title is required.', 'error');
      return;
    }

    try {
      setSaveStatus('saving');
      const finalStatus = 'active';
      const payload = { ...product, status: finalStatus, id: product.id || undefined } as Record<
        string,
        unknown
      >;

      let savedId: string | null = product.id;

      if (!product.id) {
        const created: any = await toursApi.create(payload);
        const newTour =
          typeof created === 'object' && created !== null && 'tour' in created
            ? created.tour
            : created;
        savedId = newTour?.id ?? null;
        setProduct((prev) => ({ ...prev, id: savedId ?? prev.id }));
      } else {
        await toursApi.update(product.id, payload);
      }

      lastSavedSnapshotRef.current = serializeProductSnapshot(product);
      setSaveStatus('saved');
      toast('Tour published!', 'success');
      router.push(adminRoutes.tours());
    } catch {
      setSaveStatus('unsaved');
      toast('Failed to publish tour.', 'error');
    }
  }, [product, router]);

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

  const handleBack = () => router.push(adminRoutes.tours());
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
            <Label htmlFor="tour-slug">Slug</Label>
            <Input
              id="tour-slug"
              value={product.slug}
              onChange={(event) => updateProduct('slug', event.target.value)}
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
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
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
            <Label htmlFor="tour-duration">Duration</Label>
            <Input
              id="tour-duration"
              value={product.duration}
              onChange={(event) => updateProduct('duration', event.target.value)}
              placeholder="2h"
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
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tour-main-image">Main image URL</Label>
              <Input
                id="tour-main-image"
                value={product.mainImage}
                onChange={(event) => updateProduct('mainImage', event.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-gallery">Gallery URLs</Label>
              <Textarea
                id="tour-gallery"
                rows={6}
                value={listToLines(product.gallery)}
                onChange={(event) => updateProduct('gallery', linesToList(event.target.value))}
                placeholder="One image URL per line"
              />
            </div>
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
          <div className="overflow-hidden rounded-xl border bg-slate-50">
            {product.mainImage ? (
              <Image
                src={product.mainImage}
                alt={product.title || 'Tour preview'}
                width={1200}
                height={800}
                className="h-full min-h-64 w-full object-cover"
              />
            ) : (
              <div className="text-muted-foreground flex min-h-64 items-center justify-center text-sm">
                Add a main image URL to preview the tour cover.
              </div>
            )}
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
          <div className="space-y-2">
            <Label htmlFor="tour-full-description">Full description</Label>
            <Textarea
              id="tour-full-description"
              rows={10}
              value={product.fullDesc}
              onChange={(event) => updateProduct('fullDesc', event.target.value)}
              placeholder="Full detail page description"
            />
          </div>
        </div>
      ),
    },
    {
      key: 'locations',
      label: sectionLabels.locations,
      content: (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tour-locations">Linked locations</Label>
            <Textarea
              id="tour-locations"
              rows={5}
              value={listToLines(product.locations)}
              onChange={(event) => updateProduct('locations', linesToList(event.target.value))}
              placeholder="One location name per line"
            />
          </div>
          {locationsList.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {locationsList.slice(0, 12).map((location: any) => (
                <Badge key={location.id ?? location.slug ?? location.name} variant="secondary">
                  {location.name}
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
          <div className="space-y-2">
            <Label htmlFor="tour-highlights">Highlights</Label>
            <Textarea
              id="tour-highlights"
              rows={8}
              value={listToLines(product.highlights)}
              onChange={(event) => updateProduct('highlights', linesToList(event.target.value))}
              placeholder="One highlight per line"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-inclusions">Inclusions</Label>
            <Textarea
              id="tour-inclusions"
              rows={8}
              value={listToLines(product.inclusions)}
              onChange={(event) => updateProduct('inclusions', linesToList(event.target.value))}
              placeholder="One inclusion per line"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-exclusions">Exclusions</Label>
            <Textarea
              id="tour-exclusions"
              rows={8}
              value={listToLines(product.exclusions)}
              onChange={(event) => updateProduct('exclusions', linesToList(event.target.value))}
              placeholder="One exclusion per line"
            />
          </div>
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
        <div className="space-y-2">
          <Label htmlFor="tour-itinerary">Itinerary stops</Label>
          <Textarea
            id="tour-itinerary"
            rows={8}
            value={(product.itinerary ?? [])
              .map((stop) =>
                [stop.title, stop.description, stop.duration].filter(Boolean).join(' | ')
              )
              .join('\n')}
            onChange={(event) =>
              updateProduct(
                'itinerary',
                event.target.value
                  .split('\n')
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => {
                    const [title = '', description = '', duration = ''] = line
                      .split('|')
                      .map((part) => part.trim());
                    return { title, type: 'stop', description, duration, lat: 0, lng: 0 };
                  })
              )
            }
            placeholder="Stop title | Description | Duration"
          />
        </div>
      ),
    },
    {
      key: 'logistics',
      label: sectionLabels.logistics,
      content: (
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
          <div className="space-y-2">
            <Label htmlFor="tour-guide-langs">Guide languages</Label>
            <Input
              id="tour-guide-langs"
              value={product.logistics.guideLangs}
              onChange={(event) =>
                updateProductState((prev) => ({
                  ...prev,
                  logistics: { ...prev.logistics, guideLangs: event.target.value },
                }))
              }
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <p className="text-sm font-medium">Guides available</p>
              <p className="text-muted-foreground text-xs">Show guide messaging on the PDP.</p>
            </div>
            <Switch
              checked={product.guideInfo?.hasGuides ?? false}
              onCheckedChange={(checked) =>
                updateProductState((prev) => ({
                  ...prev,
                  guideInfo: { ...prev.guideInfo!, hasGuides: Boolean(checked) },
                }))
              }
            />
          </div>
        </div>
      ),
    },
    {
      key: 'meeting',
      label: sectionLabels.meeting,
      content: (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tour-meeting-type">Meeting type</Label>
              <select
                id="tour-meeting-type"
                className="border-input bg-background h-10 w-full rounded-md border px-3 py-2 text-sm"
                value={product.meetingInfo?.meetingType ?? 'PICKUP_ONLY'}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    meetingInfo: {
                      ...prev.meetingInfo!,
                      meetingType: event.target.value as NonNullable<
                        ProductState['meetingInfo']
                      >['meetingType'],
                    },
                  }))
                }
              >
                <option value="MEET_AT_POINT">Meet at point</option>
                <option value="PICKUP_ONLY">Pickup only</option>
                <option value="MEET_OR_PICKUP">Meet or pickup</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-pickup-details">Pickup details</Label>
              <Input
                id="tour-pickup-details"
                value={product.meetingInfo?.pickupDetails ?? ''}
                onChange={(event) =>
                  updateProductState((prev) => ({
                    ...prev,
                    meetingInfo: { ...prev.meetingInfo!, pickupDetails: event.target.value },
                  }))
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tour-meeting-points">Meeting points</Label>
            <Textarea
              id="tour-meeting-points"
              rows={6}
              value={(product.meetingInfo?.meetingPoints ?? [])
                .map((point) => [point.address, point.instructions].filter(Boolean).join(' | '))
                .join('\n')}
              onChange={(event) =>
                updateProductState((prev) => ({
                  ...prev,
                  meetingInfo: {
                    ...prev.meetingInfo!,
                    meetingPoints: event.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line) => {
                        const [address = '', instructions = ''] = line
                          .split('|')
                          .map((part) => part.trim());
                        return { address, instructions, lat: 0, lng: 0 };
                      }),
                  },
                }))
              }
              placeholder="Address | Instructions"
            />
          </div>
        </div>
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
            <div className="space-y-2">
              <Label htmlFor="tour-booking-questions">Booking questions</Label>
              <Textarea
                id="tour-booking-questions"
                rows={6}
                value={(product.bookingQuestions ?? [])
                  .map(
                    (question) =>
                      `${question.question} | ${question.required ? 'required' : 'optional'}`
                  )
                  .join('\n')}
                onChange={(event) =>
                  updateProduct(
                    'bookingQuestions',
                    event.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line) => {
                        const [question = '', required = 'optional'] = line
                          .split('|')
                          .map((part) => part.trim());
                        return { question, required: required.toLowerCase() === 'required' };
                      })
                  )
                }
                placeholder="Question | required"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tour-addons">Add-ons</Label>
              <Textarea
                id="tour-addons"
                rows={6}
                value={(product.addons ?? [])
                  .map(
                    (addon) =>
                      `${addon.label} | ${addon.price} | ${addon.perPerson ? 'per_person' : 'flat'}`
                  )
                  .join('\n')}
                onChange={(event) =>
                  updateProduct(
                    'addons',
                    event.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line) => {
                        const [label = '', price = '0', mode = 'flat'] = line
                          .split('|')
                          .map((part) => part.trim());
                        return { label, price: Number(price), perPerson: mode === 'per_person' };
                      })
                  )
                }
                placeholder="Addon label | 25 | per_person"
              />
            </div>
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

  return (
    <TourEditorLayout
      title={product.title || 'New Tour'}
      subtitle={product.id ? `Editing tour ${product.id.slice(0, 8)}` : 'Creating a new tour'}
      sections={sections}
      saveStatus={saveStatus}
      onBack={handleBack}
      onSave={() => void handleSave()}
      onPreview={product.slug ? () => window.open(`/tours/${product.slug}`, '_blank') : undefined}
      hasTourOptions={!!product.id}
      tourOptionsHref={product.id ? adminRoutes.tourOptions(product.id) : undefined}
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
  );
}
