'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { type Resolver, useForm, useWatch } from 'react-hook-form';
import { ExternalLink, MapPin, Save, Sparkles } from 'lucide-react';
import { z } from 'zod';

import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminEditorShell,
  AdminErrorState,
  AdminFormSection,
  AdminLoadingState,
  AdminMapPreview,
  AdminStatsStrip,
  AdminUnsavedChangesDialog,
  AdminValidationSummary,
  getAdminCollapsibleSectionId,
} from '@/features/admin/shared/components';
import { useAdminUnsavedChangesGuard } from '@/features/admin/shared/hooks/use-admin-unsaved-changes-guard';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { createTourOptionSchema } from '@/features/admin/tour-options/lib/tour-option-schema';
import { tourOptionsAdminApi } from '@/features/admin/tour-options/lib/tour-options-api';
import {
  createEmptyOptionDraft,
  getOptionReadiness,
  normalizeOptionDraft,
  serializeOptionDraft,
  type TourOptionDraft,
} from '@/features/admin/tour-options/lib/tour-option-types';
import { toursApi } from '@/lib/api-client';

const tourOptionFormSchema = createTourOptionSchema.extend({
  id: z.string().optional(),
});

type TourOptionFormValues = TourOptionDraft;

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
  const [tourTitle, setTourTitle] = useState('Tour');
  const [tourSlug, setTourSlug] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const tourOptionResolver = zodResolver(
    tourOptionFormSchema
  ) as unknown as Resolver<TourOptionFormValues>;
  const form = useForm<TourOptionFormValues>({
    resolver: tourOptionResolver,
    defaultValues: createEmptyOptionDraft(),
    mode: 'onBlur',
  });
  const draft =
    (useWatch({ control: form.control }) as TourOptionFormValues) ?? createEmptyOptionDraft();

  const updateDraft = useCallback(
    (key: keyof TourOptionFormValues, value: TourOptionFormValues[keyof TourOptionFormValues]) => {
      form.setValue(key as never, value as never, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    },
    [form]
  );

  const updateDraftState = useCallback(
    (updater: (current: TourOptionFormValues) => TourOptionFormValues) => {
      const current = form.getValues();
      const next = updater(current);

      (Object.keys(next) as Array<keyof TourOptionFormValues>).forEach((key) => {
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

      let nextDraft: TourOptionDraft;

      if (optionId && sourceOption) {
        nextDraft = normalizeOptionDraft(sourceOption);
      } else if (duplicateFrom && sourceOption) {
        nextDraft = normalizeOptionDraft(
          {
            ...sourceOption,
            id: undefined,
            title: `${sourceOption.title} (Copy)`,
            isPopular: false,
            isDefault: false,
          },
          options.length
        );
      } else {
        nextDraft = {
          ...createEmptyOptionDraft(),
          sortOrder: options.length,
        };
      }

      form.reset(nextDraft);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [duplicateFrom, form, optionId, tourId]);

  useEffect(() => {
    void load();
  }, [load]);

  const readiness = useMemo(() => getOptionReadiness(draft), [draft]);
  const isDirty = form.formState.isDirty;
  const saveStatus = isSaving ? 'saving' : isDirty ? 'unsaved' : 'saved';
  const mapHref =
    draft.meetingOverride?.mapUrl?.trim() ||
    (draft.meetingOverride?.lat && draft.meetingOverride?.lng
      ? `https://www.google.com/maps?q=${draft.meetingOverride.lat},${draft.meetingOverride.lng}`
      : '');

  const save = useCallback(async () => {
    const isValid = await form.trigger();
    if (!isValid) {
      toast('Review the validation summary before saving this option.', 'warning');
      return false;
    }

    setIsSaving(true);
    try {
      const currentDraft = form.getValues();
      const payload = serializeOptionDraft(currentDraft as TourOptionDraft);

      if (optionId) {
        await tourOptionsAdminApi.update(tourId, optionId, payload);
        toast('Option updated.', 'success');
      } else {
        const created = await tourOptionsAdminApi.create(tourId, payload);
        form.reset(normalizeOptionDraft(created, currentDraft.sortOrder));
        toast('Option created.', 'success');
        router.replace(adminRoutes.tourOptionEdit(tourId, created.id));
        return true;
      }

      await load();
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to save option.', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [form, load, optionId, router, tourId]);
  const unsavedChangesGuard = useAdminUnsavedChangesGuard({
    isDirty,
    onSave: save,
  });
  const handleBack = useCallback(() => {
    unsavedChangesGuard.requestTransition(() => router.push(adminRoutes.tourOptions(tourId)));
  }, [router, tourId, unsavedChangesGuard]);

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

  const navItems = [
    {
      id: 'basics',
      label: 'Basics',
      href: `#${getAdminCollapsibleSectionId('tour-option-editor-section', 'basics')}`,
    },
    {
      id: 'pricing',
      label: 'Pricing',
      href: `#${getAdminCollapsibleSectionId('tour-option-editor-section', 'pricing')}`,
    },
    {
      id: 'availability',
      label: 'Languages and schedule',
      href: `#${getAdminCollapsibleSectionId('tour-option-editor-section', 'availability')}`,
    },
    {
      id: 'meeting',
      label: 'Meeting and merchandising',
      href: `#${getAdminCollapsibleSectionId('tour-option-editor-section', 'meeting')}`,
    },
  ];
  const inspector = (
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
  );
  const footer = (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p className="text-sm font-semibold text-slate-900">Close out the option at the bottom.</p>
        <p className="text-sm text-slate-500">
          Save the draft before leaving so checkout availability and merchandising stay aligned.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {tourSlug ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/tours/${tourSlug}`} target="_blank">
              <ExternalLink data-icon="inline-start" />
              Customer preview
            </Link>
          </Button>
        ) : null}
        <Button size="sm" onClick={() => void save()} disabled={isSaving}>
          <Save data-icon="inline-start" />
          {optionId ? 'Save option' : 'Create option'}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <AdminEditorShell
        title={optionId ? draft.title || 'Edit option' : 'Create option'}
        subtitle={`Configure a sellable booking option for ${tourTitle}.`}
        saveStatus={saveStatus}
        onBack={handleBack}
        backLabel="Back to catalog"
        statusBadge={<Badge variant="secondary">{draft.status}</Badge>}
        headerMeta={
          <>
            {draft.isDefault ? <Badge variant="outline">Default</Badge> : null}
            {draft.isPopular ? <Badge variant="outline">Popular</Badge> : null}
          </>
        }
        actions={
          <>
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
        navItems={navItems}
        navTitle="Option build"
        inspector={inspector}
        inspectorTitle="Sellability"
        footer={footer}
      >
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

        <AdminValidationSummary
          errors={form.formState.errors}
          title="Fix these option details before saving or publishing."
        />

        <div className="space-y-6">
          <div id={getAdminCollapsibleSectionId('tour-option-editor-section', 'basics')}>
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
                    onChange={(event) => updateDraft('title', event.target.value)}
                    placeholder="Sunset cruise with pickup"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="option-description">Description</Label>
                  <Textarea
                    id="option-description"
                    rows={5}
                    value={draft.description || ''}
                    onChange={(event) => updateDraft('description', event.target.value)}
                    placeholder="Explain what this option includes and who it is best for."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="option-status">Status</Label>
                  <Select
                    value={draft.status}
                    onValueChange={(value) => updateDraft('status', value)}
                  >
                    <SelectTrigger id="option-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="option-sort-order">Sort order</Label>
                  <Input
                    id="option-sort-order"
                    type="number"
                    min="0"
                    value={draft.sortOrder}
                    onChange={(event) => updateDraft('sortOrder', Number(event.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                  <span>Popular option</span>
                  <Switch
                    checked={draft.isPopular}
                    onCheckedChange={(checked) => updateDraft('isPopular', Boolean(checked))}
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                  <span>Default option</span>
                  <Switch
                    checked={draft.isDefault}
                    onCheckedChange={(checked) => updateDraft('isDefault', Boolean(checked))}
                  />
                </label>
              </div>
            </AdminFormSection>
          </div>

          <div id={getAdminCollapsibleSectionId('tour-option-editor-section', 'pricing')}>
            <AdminFormSection
              title="Pricing"
              description="Configure the option-level price, child price, and policy settings."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="option-pricing-type">Pricing type</Label>
                  <Select
                    value={draft.pricingType}
                    onValueChange={(value) => updateDraft('pricingType', value)}
                  >
                    <SelectTrigger id="option-pricing-type">
                      <SelectValue placeholder="Select pricing type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PER_PERSON">Per person</SelectItem>
                      <SelectItem value="PER_GROUP">Per group</SelectItem>
                      <SelectItem value="PER_HOUR">Per hour</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="option-cancellation">Cancellation window (hours)</Label>
                  <Input
                    id="option-cancellation"
                    type="number"
                    min="0"
                    value={draft.cancellationHrs ?? ''}
                    onChange={(event) =>
                      updateDraft('cancellationHrs', toNumberOrNull(event.target.value))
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
                    onChange={(event) => updateDraft('price', Number(event.target.value) || 0)}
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
                      updateDraft('childPrice', toNumberOrNull(event.target.value))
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
                      updateDraft('originalPrice', toNumberOrNull(event.target.value))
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
                      updateDraft('discountPct', toNumberOrNull(event.target.value))
                    }
                  />
                </div>
              </div>
              <label className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm text-slate-700">
                <span>Reserve now, pay later</span>
                <Switch
                  checked={draft.reserveNowPay}
                  onCheckedChange={(checked) => updateDraft('reserveNowPay', Boolean(checked))}
                />
              </label>
            </AdminFormSection>
          </div>

          <div id={getAdminCollapsibleSectionId('tour-option-editor-section', 'availability')}>
            <AdminFormSection
              title="Languages and schedule"
              description="These option-specific settings are used by the booking widget first."
            >
              <div className="space-y-2">
                <Label htmlFor="option-greeting-language">Greeting language</Label>
                <Input
                  id="option-greeting-language"
                  value={draft.greetingLang || ''}
                  onChange={(event) => updateDraft('greetingLang', event.target.value)}
                  placeholder="English"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-languages">Languages</Label>
                <Textarea
                  id="option-languages"
                  rows={5}
                  value={listToLines(draft.languages)}
                  onChange={(event) => updateDraft('languages', linesToList(event.target.value))}
                  placeholder="One language per line"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-time-slots">Time slots</Label>
                <Textarea
                  id="option-time-slots"
                  rows={5}
                  value={listToLines(draft.timeSlots)}
                  onChange={(event) => updateDraft('timeSlots', linesToList(event.target.value))}
                  placeholder="One time per line, for example 18:30"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-availability-note">Availability note</Label>
                <Textarea
                  id="option-availability-note"
                  rows={3}
                  value={draft.availabilityNote || ''}
                  onChange={(event) => updateDraft('availabilityNote', event.target.value)}
                  placeholder="Any option-specific pickup or departure limitation."
                />
              </div>
            </AdminFormSection>
          </div>

          <div id={getAdminCollapsibleSectionId('tour-option-editor-section', 'meeting')}>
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
                  onChange={(event) => updateDraft('meetingPoint', event.target.value)}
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
                      updateDraftState((current) => ({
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
                      updateDraftState((current) => ({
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
                      updateDraftState((current) => ({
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
                      updateDraftState((current) => ({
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
                      updateDraftState((current) => ({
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
                      updateDraftState((current) => ({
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
                    updateDraft('summaryBullets', linesToList(event.target.value))
                  }
                  placeholder="One customer-facing bullet per line"
                />
              </div>
            </AdminFormSection>
          </div>
        </div>
      </AdminEditorShell>

      <AdminUnsavedChangesDialog
        open={unsavedChangesGuard.dialogOpen}
        onOpenChange={unsavedChangesGuard.setDialogOpen}
        onSave={() => {
          void unsavedChangesGuard.saveAndContinue();
        }}
        onDiscard={unsavedChangesGuard.discardAndContinue}
        isSaving={isSaving || unsavedChangesGuard.isContinuing}
        title="Leave with unsaved option changes?"
        description="Save the current tour option before leaving, or discard these edits and continue back to the option catalog."
        saveLabel="Save and leave"
        discardLabel="Leave without saving"
      />
    </>
  );
}
