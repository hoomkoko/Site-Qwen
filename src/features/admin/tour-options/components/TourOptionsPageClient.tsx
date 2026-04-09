'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';

import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminEntityDrawer,
  AdminErrorState,
  AdminFormSection,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { getCsrfToken, toursApi } from '@/lib/api-client';

interface TourOption {
  id: string;
  tourId: string;
  title: string;
  description: string | null;
  price: number;
  originalPrice: number | null;
  discountPct: number | null;
  isPopular: boolean;
  greetingLang: string | null;
  meetingPoint: string | null;
  cancellationHrs: number | null;
  reserveNowPay: boolean;
  sortOrder: number;
}

type OptionDraft = Omit<TourOption, 'id' | 'tourId'> & { id?: string };

const emptyDraft = (): OptionDraft => ({
  title: '',
  description: '',
  price: 0,
  originalPrice: null,
  discountPct: null,
  isPopular: false,
  greetingLang: '',
  meetingPoint: '',
  cancellationHrs: null,
  reserveNowPay: true,
  sortOrder: 0,
});

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const csrfToken = getCsrfToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data as T;
}

export default function TourOptionsPageClient({ tourId }: { tourId: string }) {
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const [options, setOptions] = useState<TourOption[]>([]);
  const [tourTitle, setTourTitle] = useState('');
  const [tourSlug, setTourSlug] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<OptionDraft>(emptyDraft());
  const [isSaving, setIsSaving] = useState(false);

  const loadOptions = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);

    try {
      const [nextOptions, tour] = await Promise.all([
        apiFetch<TourOption[]>(`/api/admin/tours/${tourId}/options`),
        toursApi.get(tourId),
      ]);

      const resolvedTour =
        typeof tour === 'object' && tour !== null && 'tour' in tour ? tour.tour : tour;

      setOptions(nextOptions);
      setTourTitle(resolvedTour?.title || 'Tour');
      setTourSlug(resolvedTour?.slug || '');
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [tourId]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  const popularCount = useMemo(
    () => options.filter((option) => option.isPopular).length,
    [options]
  );

  const handleSave = useCallback(async () => {
    if (!draft.title.trim()) {
      toast('Option title is required.', 'warning');
      return;
    }

    setIsSaving(true);

    try {
      if (draft.id) {
        await apiFetch(`/api/admin/tours/${tourId}/options/${draft.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: draft.title.trim(),
            description: draft.description?.trim() || null,
            price: draft.price,
            originalPrice: draft.originalPrice,
            discountPct: draft.discountPct,
            isPopular: draft.isPopular,
            greetingLang: draft.greetingLang?.trim() || null,
            meetingPoint: draft.meetingPoint?.trim() || null,
            cancellationHrs: draft.cancellationHrs,
            reserveNowPay: draft.reserveNowPay,
            sortOrder: draft.sortOrder,
          }),
        });
        toast('Option updated.', 'success');
      } else {
        await apiFetch(`/api/admin/tours/${tourId}/options`, {
          method: 'POST',
          body: JSON.stringify({
            title: draft.title.trim(),
            description: draft.description?.trim() || null,
            price: draft.price,
            originalPrice: draft.originalPrice,
            discountPct: draft.discountPct,
            isPopular: draft.isPopular,
            greetingLang: draft.greetingLang?.trim() || null,
            meetingPoint: draft.meetingPoint?.trim() || null,
            cancellationHrs: draft.cancellationHrs,
            reserveNowPay: draft.reserveNowPay,
            sortOrder: options.length,
          }),
        });
        toast('Option created.', 'success');
      }

      setOpen(false);
      setDraft(emptyDraft());
      await loadOptions();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to save option.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [draft, loadOptions, options.length, tourId]);

  const handleReorder = useCallback(
    async (option: TourOption, direction: -1 | 1) => {
      const currentIndex = options.findIndex((item) => item.id === option.id);
      const targetIndex = currentIndex + direction;

      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= options.length) {
        return;
      }

      const target = options[targetIndex];

      try {
        await Promise.all([
          apiFetch(`/api/admin/tours/${tourId}/options/${option.id}`, {
            method: 'PUT',
            body: JSON.stringify({ sortOrder: target.sortOrder }),
          }),
          apiFetch(`/api/admin/tours/${tourId}/options/${target.id}`, {
            method: 'PUT',
            body: JSON.stringify({ sortOrder: option.sortOrder }),
          }),
        ]);
        await loadOptions();
      } catch {
        toast('Failed to reorder options.', 'error');
      }
    },
    [loadOptions, options, tourId]
  );

  if (isLoading) {
    return <AdminLoadingState label="Loading tour options..." />;
  }

  if (hasError) {
    return (
      <AdminErrorState
        title="Tour options unavailable"
        message="The option catalog for this tour could not be loaded."
        onRetry={() => {
          void loadOptions();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Tour Options"
          description={`Manage pricing variants, default choices, cancellation windows, and reserve-now-pay-later behavior for ${tourTitle}.`}
          meta={
            <>
              <Badge variant="secondary">{options.length} options</Badge>
              <Badge variant="outline">{popularCount} popular</Badge>
            </>
          }
          actions={
            <>
              <Button variant="outline" asChild>
                <Link href={adminRoutes.tour(tourId)}>
                  <ArrowLeft data-icon="inline-start" />
                  Back to editor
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
              <Button
                onClick={() => {
                  setDraft({ ...emptyDraft(), sortOrder: options.length });
                  setOpen(true);
                }}
              >
                <Plus data-icon="inline-start" />
                Add option
              </Button>
            </>
          }
        />

        <AdminStatsStrip
          items={[
            {
              label: 'Catalog size',
              value: options.length,
              hint: 'Distinct booking variants available for this tour',
            },
            {
              label: 'Popular options',
              value: popularCount,
              hint: 'Options flagged as highlighted choices',
            },
            {
              label: 'Reserve now pay later',
              value: options.filter((option) => option.reserveNowPay).length,
              hint: 'Options currently supporting delayed payment',
            },
            {
              label: 'Customer-ready copy',
              value: options.filter((option) => Boolean(option.description?.trim())).length,
              hint: 'Options with customer-facing descriptive copy filled in',
            },
          ]}
        />

        <div className="grid gap-4">
          {options.map((option, index) => (
            <div
              key={option.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-900">{option.title}</h3>
                    {option.isPopular ? <Badge variant="secondary">Popular</Badge> : null}
                    {option.reserveNowPay ? (
                      <Badge variant="outline">Reserve now pay later</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-500">
                    {option.description ||
                      'No description yet. Use this area to clarify what customers get.'}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                    <Badge variant="outline">Order #{index + 1}</Badge>
                    <Badge variant="outline">Price {option.price}</Badge>
                    <Badge variant="outline">Cancellation {option.cancellationHrs ?? 0}h</Badge>
                    <Badge variant="outline">
                      {option.greetingLang || 'Default greeting language'}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDraft({
                        id: option.id,
                        title: option.title,
                        description: option.description || '',
                        price: option.price,
                        originalPrice: option.originalPrice,
                        discountPct: option.discountPct,
                        isPopular: option.isPopular,
                        greetingLang: option.greetingLang || '',
                        meetingPoint: option.meetingPoint || '',
                        cancellationHrs: option.cancellationHrs,
                        reserveNowPay: option.reserveNowPay,
                        sortOrder: option.sortOrder,
                      });
                      setOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDraft({
                        title: `${option.title} (Copy)`,
                        description: option.description || '',
                        price: option.price,
                        originalPrice: option.originalPrice,
                        discountPct: option.discountPct,
                        isPopular: false,
                        greetingLang: option.greetingLang || '',
                        meetingPoint: option.meetingPoint || '',
                        cancellationHrs: option.cancellationHrs,
                        reserveNowPay: option.reserveNowPay,
                        sortOrder: options.length,
                      });
                      setOpen(true);
                    }}
                  >
                    <Copy data-icon="inline-start" />
                    Duplicate
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void handleReorder(option, -1);
                    }}
                  >
                    <ArrowUp data-icon="inline-start" />
                    Up
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void handleReorder(option, 1);
                    }}
                  >
                    <ArrowDown data-icon="inline-start" />
                    Down
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      askConfirm(
                        'Delete option',
                        `Delete "${option.title}" from this tour?`,
                        async () => {
                          try {
                            await apiFetch(`/api/admin/tours/${tourId}/options/${option.id}`, {
                              method: 'DELETE',
                            });
                            toast('Option deleted.', 'success');
                            await loadOptions();
                          } catch (error) {
                            toast(
                              error instanceof Error ? error.message : 'Failed to delete option.',
                              'error'
                            );
                          }
                        }
                      )
                    }
                  >
                    <Trash2 data-icon="inline-start" />
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {options.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-10 text-center">
              <p className="text-base font-semibold text-slate-900">No options configured yet.</p>
              <p className="mt-2 text-sm text-slate-500">
                Create the first option to define how this tour is sold to customers.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <AdminEntityDrawer
        open={open}
        onOpenChange={setOpen}
        title={draft.id ? 'Edit option' : 'Create option'}
        description="Keep the option catalog clean, customer-readable, and ready for booking."
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleSave()} disabled={isSaving}>
              {draft.id ? 'Save changes' : 'Create option'}
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          <AdminFormSection
            title="Option basics"
            description="These are the customer-facing details for this booking variant."
          >
            <div className="space-y-2">
              <Label htmlFor="option-title">Title</Label>
              <Input
                id="option-title"
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, title: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="option-description">Description</Label>
              <Textarea
                id="option-description"
                value={draft.description || ''}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, description: event.target.value }))
                }
              />
            </div>
          </AdminFormSection>

          <AdminFormSection
            title="Pricing and policy"
            description="Configure pricing behavior, discounts, and cancellation windows."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="option-price">Price</Label>
                <Input
                  id="option-price"
                  type="number"
                  value={draft.price}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, price: Number(event.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-original-price">Original price</Label>
                <Input
                  id="option-original-price"
                  type="number"
                  value={draft.originalPrice ?? ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      originalPrice: event.target.value ? Number(event.target.value) : null,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-discount">Discount %</Label>
                <Input
                  id="option-discount"
                  type="number"
                  value={draft.discountPct ?? ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      discountPct: event.target.value ? Number(event.target.value) : null,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-cancellation">Cancellation window (hours)</Label>
                <Input
                  id="option-cancellation"
                  type="number"
                  value={draft.cancellationHrs ?? ''}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      cancellationHrs: event.target.value ? Number(event.target.value) : null,
                    }))
                  }
                />
              </div>
            </div>
          </AdminFormSection>

          <AdminFormSection
            title="Customer experience"
            description="Set the meeting point note and optional greeting language cue."
          >
            <div className="space-y-2">
              <Label htmlFor="option-language">Greeting language</Label>
              <Input
                id="option-language"
                value={draft.greetingLang || ''}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, greetingLang: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="option-meeting">Meeting point note</Label>
              <Textarea
                id="option-meeting"
                value={draft.meetingPoint || ''}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, meetingPoint: event.target.value }))
                }
              />
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-3 text-sm text-slate-700">
                <Checkbox
                  checked={draft.isPopular}
                  onCheckedChange={(value) =>
                    setDraft((current) => ({ ...current, isPopular: Boolean(value) }))
                  }
                />
                Mark as popular
              </label>
              <label className="flex items-center gap-3 text-sm text-slate-700">
                <Checkbox
                  checked={draft.reserveNowPay}
                  onCheckedChange={(value) =>
                    setDraft((current) => ({ ...current, reserveNowPay: Boolean(value) }))
                  }
                />
                Reserve now, pay later
              </label>
            </div>
          </AdminFormSection>
        </div>
      </AdminEntityDrawer>
      {confirmDialog}
    </>
  );
}
