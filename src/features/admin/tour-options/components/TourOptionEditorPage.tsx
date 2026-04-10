'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, MapPin, Save, Sparkles } from 'lucide-react';

import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminErrorState,
  AdminFormSection,
  AdminLoadingState,
  AdminMapPreview,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { tourOptionsAdminApi } from '@/features/admin/tour-options/lib/tour-options-api';
import {
  createEmptyOptionDraft,
  getOptionReadiness,
  normalizeOptionDraft,
  serializeOptionDraft,
  type TourOptionDraft,
} from '@/features/admin/tour-options/lib/tour-option-types';
import { toursApi } from '@/lib/api-client';

function listToLines(items: string[]) {
  return items.filter(Boolean).join('\n');
}

function linesToList(value: string) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function toNumberOrNull(value: string) {
  return value.trim() ? Number(value) || 0 : null;
}

export default function TourOptionEditorPage({
  tourId,
  optionId,
}: {
  tourId: string;
  optionId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const duplicateFrom = searchParams.get('from');
  const [draft, setDraft] = useState<TourOptionDraft>(createEmptyOptionDraft());
  const [tourTitle, setTourTitle] = useState('Tour');
  const [tourSlug, setTourSlug] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);

    try {
      const [tour, options, sourceOption] = await Promise.all([
        toursApi.get(tourId),
        tourOptionsAdminApi.list(tourId),
        optionId
          ? tourOptionsAdminApi.get(tourId, optionId)
          : duplicateFrom
            ? tourOptionsAdminApi.get(tourId, duplicateFrom)
            : Promise.resolve(null),
      ]);

      const resolvedTour =
        typeof tour === 'object' && tour !== null && 'tour' in tour ? tour.tour : tour;

      setTourTitle(resolvedTour?.title || 'Tour');
      setTourSlug(resolvedTour?.slug || '');

      if (optionId && sourceOption) {
        setDraft(normalizeOptionDraft(sourceOption));
      } else if (duplicateFrom && sourceOption) {
        setDraft(
          normalizeOptionDraft(
            {
              ...sourceOption,
              id: undefined,
              title: `${sourceOption.title} (Copy)`,
              isPopular: false,
              isDefault: false,
            },
            options.length
          )
        );
      } else {
        setDraft({
          ...createEmptyOptionDraft(),
          sortOrder: options.length,
        });
      }
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [duplicateFrom, optionId, tourId]);

  useEffect(() => {
    void load();
  }, [load]);

  const readiness = useMemo(() => getOptionReadiness(draft), [draft]);
  const mapHref =
    draft.meetingOverride?.mapUrl?.trim() ||
    (draft.meetingOverride?.lat && draft.meetingOverride?.lng
      ? `https://www.google.com/maps?q=${draft.meetingOverride.lat},${draft.meetingOverride.lng}`
      : '');

  const save = useCallback(async () => {
    if (!draft.title.trim()) {
      toast('Option title is required.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const payload = serializeOptionDraft(draft);

      if (optionId) {
        await tourOptionsAdminApi.update(tourId, optionId, payload);
        toast('Option updated.', 'success');
      } else {
        const created = await tourOptionsAdminApi.create(tourId, payload);
        toast('Option created.', 'success');
        router.replace(adminRoutes.tourOptionEdit(tourId, created.id));
        return;
      }

      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to save option.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [draft, load, optionId, router, tourId]);

  if (isLoading) {
    return <AdminLoadingState label="Loading option editor..." />;
  }

  if (hasError) {
    return (
      <AdminErrorState
        title="Option editor unavailable"
        message="The option editor could not be loaded for this tour."
        onRetry={() => {
          void load();
        }}
      />
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader
        title={optionId ? draft.title || 'Edit option' : 'Create option'}
        description={`Configure a sellable booking option for ${tourTitle}.`}
        meta={
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{draft.status}</Badge>
            {draft.isDefault ? <Badge variant="outline">Default</Badge> : null}
            {draft.isPopular ? <Badge variant="outline">Popular</Badge> : null}
          </div>
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={adminRoutes.tourOptions(tourId)}>
                <ArrowLeft data-icon="inline-start" />
                Back to catalog
              </Link>
            </Button>
            {tourSlug ? (
              <Button variant="outline" asChild>
                <Link href={`/tours/${tourSlug}`} target="_blank">
                  <ExternalLink data-icon="inline-start" />
                  Customer preview
                </Link>
              </Button>
            ) : null}
            <Button onClick={() => void save()} disabled={isSaving}>
              <Save data-icon="inline-start" />
              {optionId ? 'Save option' : 'Create option'}
            </Button>
          </>
        }
      />

      <AdminStatsStrip
        items={[
          {
            label: 'Readiness',
            value: `${readiness.score}%`,
            hint: 'Sellable-field completion score',
          },
          {
            label: 'Languages',
            value: draft.languages.length,
            hint: 'Option-level language choices',
          },
          {
            label: 'Time slots',
            value: draft.timeSlots.length,
            hint: 'Option-specific departures',
          },
          {
            label: 'Bullets',
            value: draft.summaryBullets.filter((item) => item.trim()).length,
            hint: 'Merchandising bullets ready for the PDP',
          },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr),420px]">
        <div className="space-y-6">
          <AdminFormSection
            title="Basics"
            description="These are the core customer-facing details for the option."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="option-title">Title</Label>
                <Input
                  id="option-title"
                  value={draft.title}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="Sunset cruise with pickup"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="option-description">Description</Label>
                <Textarea
                  id="option-description"
                  rows={5}
                  value={draft.description || ''}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Explain what this option includes and who it is best for."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-status">Status</Label>
                <select
                  id="option-status"
                  className="border-input bg-background h-10 w-full rounded-md border px-3 py-2 text-sm"
                  value={draft.status}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, status: event.target.value }))
                  }
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-sort-order">Sort order</Label>
                <Input
                  id="option-sort-order"
                  type="number"
                  min="0"
                  value={draft.sortOrder}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      sortOrder: Number(event.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                <span>Popular option</span>
                <Switch
                  checked={draft.isPopular}
                  onCheckedChange={(checked) =>
                    setDraft((current) => ({ ...current, isPopular: Boolean(checked) }))
                  }
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                <span>Default option</span>
                <Switch
                  checked={draft.isDefault}
                  onCheckedChange={(checked) =>
                    setDraft((current) => ({ ...current, isDefault: Boolean(checked) }))
                  }
                />
              </label>
            </div>
          </AdminFormSection>

          <AdminFormSection
            title="Pricing"
            description="Configure the option-level price, child price, and policy settings."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="option-pricing-type">Pricing type</Label>
                <select
                  id="option-pricing-type"
                  className="border-input bg-background h-10 w-full rounded-md border px-3 py-2 text-sm"
                  value={draft.pricingType}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, pricingType: event.target.value }))
                  }
                >
                  <option value="PER_PERSON">Per person</option>
                  <option value="PER_GROUP">Per group</option>
                  <option value="PER_HOUR">Per hour</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-cancellation">Cancellation window (hours)</Label>
                <Input
                  id="option-cancellation"
                  type="number"
                  min="0"
                  value={draft.cancellationHrs ?? ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      cancellationHrs: toNumberOrNull(event.target.value),
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-price">Adult price</Label>
                <Input
                  id="option-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.price}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, price: Number(event.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-child-price">Child price</Label>
                <Input
                  id="option-child-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.childPrice ?? ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      childPrice: toNumberOrNull(event.target.value),
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-original-price">Original price</Label>
                <Input
                  id="option-original-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.originalPrice ?? ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      originalPrice: toNumberOrNull(event.target.value),
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-discount">Discount %</Label>
                <Input
                  id="option-discount"
                  type="number"
                  min="0"
                  max="100"
                  value={draft.discountPct ?? ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      discountPct: toNumberOrNull(event.target.value),
                    }))
                  }
                />
              </div>
            </div>
            <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
              <span>Reserve now, pay later</span>
              <Switch
                checked={draft.reserveNowPay}
                onCheckedChange={(checked) =>
                  setDraft((current) => ({ ...current, reserveNowPay: Boolean(checked) }))
                }
              />
            </label>
          </AdminFormSection>

          <AdminFormSection
            title="Languages and schedule"
            description="These option-specific settings are used by the booking widget first."
          >
            <div className="space-y-2">
              <Label htmlFor="option-greeting-language">Greeting language</Label>
              <Input
                id="option-greeting-language"
                value={draft.greetingLang || ''}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, greetingLang: event.target.value }))
                }
                placeholder="English"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="option-languages">Languages</Label>
              <Textarea
                id="option-languages"
                rows={5}
                value={listToLines(draft.languages)}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    languages: linesToList(event.target.value),
                  }))
                }
                placeholder="One language per line"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="option-time-slots">Time slots</Label>
              <Textarea
                id="option-time-slots"
                rows={5}
                value={listToLines(draft.timeSlots)}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    timeSlots: linesToList(event.target.value),
                  }))
                }
                placeholder="One time per line, for example 18:30"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="option-availability-note">Availability note</Label>
              <Textarea
                id="option-availability-note"
                rows={3}
                value={draft.availabilityNote || ''}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, availabilityNote: event.target.value }))
                }
                placeholder="Any option-specific pickup or departure limitation."
              />
            </div>
          </AdminFormSection>

          <AdminFormSection
            title="Meeting and merchandising"
            description="Use these fields to tailor the meeting message and sales copy for this option."
          >
            <div className="space-y-2">
              <Label htmlFor="option-meeting-point">Meeting point note</Label>
              <Textarea
                id="option-meeting-point"
                rows={3}
                value={draft.meetingPoint || ''}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, meetingPoint: event.target.value }))
                }
                placeholder="Meet beside Kabatas Pier gate B."
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="option-meeting-label">Override label</Label>
                <Input
                  id="option-meeting-label"
                  value={draft.meetingOverride?.label || ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      meetingOverride: {
                        label: event.target.value,
                        address: current.meetingOverride?.address || '',
                        instructions: current.meetingOverride?.instructions || '',
                        lat: current.meetingOverride?.lat || 0,
                        lng: current.meetingOverride?.lng || 0,
                        mapUrl: current.meetingOverride?.mapUrl || '',
                      },
                    }))
                  }
                  placeholder="Sunset departure point"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-meeting-address">Override address</Label>
                <Input
                  id="option-meeting-address"
                  value={draft.meetingOverride?.address || ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      meetingOverride: {
                        label: current.meetingOverride?.label || '',
                        address: event.target.value,
                        instructions: current.meetingOverride?.instructions || '',
                        lat: current.meetingOverride?.lat || 0,
                        lng: current.meetingOverride?.lng || 0,
                        mapUrl: current.meetingOverride?.mapUrl || '',
                      },
                    }))
                  }
                  placeholder="Kabatas Pier, Istanbul"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="option-meeting-instructions">Override instructions</Label>
                <Textarea
                  id="option-meeting-instructions"
                  rows={3}
                  value={draft.meetingOverride?.instructions || ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      meetingOverride: {
                        label: current.meetingOverride?.label || '',
                        address: current.meetingOverride?.address || '',
                        instructions: event.target.value,
                        lat: current.meetingOverride?.lat || 0,
                        lng: current.meetingOverride?.lng || 0,
                        mapUrl: current.meetingOverride?.mapUrl || '',
                      },
                    }))
                  }
                  placeholder="Arrive 15 minutes early and look for the SeaLand host."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-meeting-lat">Latitude</Label>
                <Input
                  id="option-meeting-lat"
                  type="number"
                  step="any"
                  value={draft.meetingOverride?.lat || ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      meetingOverride: {
                        label: current.meetingOverride?.label || '',
                        address: current.meetingOverride?.address || '',
                        instructions: current.meetingOverride?.instructions || '',
                        lat: Number(event.target.value) || 0,
                        lng: current.meetingOverride?.lng || 0,
                        mapUrl: current.meetingOverride?.mapUrl || '',
                      },
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-meeting-lng">Longitude</Label>
                <Input
                  id="option-meeting-lng"
                  type="number"
                  step="any"
                  value={draft.meetingOverride?.lng || ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      meetingOverride: {
                        label: current.meetingOverride?.label || '',
                        address: current.meetingOverride?.address || '',
                        instructions: current.meetingOverride?.instructions || '',
                        lat: current.meetingOverride?.lat || 0,
                        lng: Number(event.target.value) || 0,
                        mapUrl: current.meetingOverride?.mapUrl || '',
                      },
                    }))
                  }
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="option-meeting-map-url">Map URL</Label>
                <Input
                  id="option-meeting-map-url"
                  value={draft.meetingOverride?.mapUrl || ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      meetingOverride: {
                        label: current.meetingOverride?.label || '',
                        address: current.meetingOverride?.address || '',
                        instructions: current.meetingOverride?.instructions || '',
                        lat: current.meetingOverride?.lat || 0,
                        lng: current.meetingOverride?.lng || 0,
                        mapUrl: event.target.value,
                      },
                    }))
                  }
                  placeholder="https://maps.google.com/..."
                />
              </div>
              {(draft.meetingOverride?.lat !== 0 || draft.meetingOverride?.lng !== 0) && (
                <div className="md:col-span-2">
                  <AdminMapPreview
                    pins={[
                      {
                        lat: draft.meetingOverride?.lat || 0,
                        lng: draft.meetingOverride?.lng || 0,
                        label: draft.meetingOverride?.label || 'Meeting point',
                        popupContent: draft.meetingOverride?.address || '',
                      },
                    ]}
                    height="h-48"
                  />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="option-summary-bullets">Summary bullets</Label>
              <Textarea
                id="option-summary-bullets"
                rows={5}
                value={listToLines(draft.summaryBullets)}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    summaryBullets: linesToList(event.target.value),
                  }))
                }
                placeholder="One customer-facing bullet per line"
              />
            </div>
          </AdminFormSection>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="size-4 text-slate-500" />
              <p className="text-sm font-semibold text-slate-900">Readiness checklist</p>
            </div>
            <div className="mb-4 flex items-end gap-2">
              <span className="text-3xl font-black text-slate-900">{readiness.score}%</span>
              <span className="text-sm text-slate-500">ready</span>
            </div>
            <div className="space-y-2">
              {readiness.checks.map((check) => (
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

          <div className="rounded-3xl border bg-white p-6 shadow-sm">
            <p className="mb-4 text-sm font-semibold text-slate-900">Customer preview</p>
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
              <div className="flex flex-wrap items-center gap-2">
                {draft.isDefault ? <Badge variant="outline">Default</Badge> : null}
                {draft.isPopular ? <Badge variant="secondary">Popular</Badge> : null}
                <Badge variant="outline">{draft.pricingType}</Badge>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {draft.title.trim() || 'Untitled option'}
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  {draft.description?.trim() ||
                    'Add a clear description so guests understand what this option changes.'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-black text-slate-900">{draft.price || 0}</p>
                {draft.childPrice !== null ? (
                  <p className="text-sm text-slate-500">Child price: {draft.childPrice}</p>
                ) : null}
              </div>
              <div className="space-y-2 text-sm text-slate-600">
                <p>Languages: {draft.languages.join(', ') || draft.greetingLang || 'Not set'}</p>
                <p>Times: {draft.timeSlots.join(', ') || 'Not set'}</p>
                <p>Meeting: {draft.meetingPoint?.trim() || 'Tour default details'}</p>
                {mapHref ? (
                  <a
                    href={mapHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-slate-700 underline"
                  >
                    <MapPin className="size-4" />
                    Open meeting map
                  </a>
                ) : null}
              </div>
              {draft.summaryBullets.filter((item) => item.trim()).length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {draft.summaryBullets
                    .filter((item) => item.trim())
                    .map((item) => (
                      <li key={item} className="rounded-xl bg-white px-3 py-2">
                        {item}
                      </li>
                    ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
