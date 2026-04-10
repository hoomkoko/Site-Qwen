'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';

import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AdminErrorState,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { tourOptionsAdminApi } from '@/features/admin/tour-options/lib/tour-options-api';
import type { AdminTourOption } from '@/features/admin/tour-options/lib/tour-option-types';
import { toursApi } from '@/lib/api-client';

export default function TourOptionsPageClient({ tourId }: { tourId: string }) {
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const [options, setOptions] = useState<AdminTourOption[]>([]);
  const [tourTitle, setTourTitle] = useState('Tour');
  const [tourSlug, setTourSlug] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const loadOptions = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);

    try {
      const [nextOptions, tour] = await Promise.all([
        tourOptionsAdminApi.list(tourId),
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

  const defaultCount = useMemo(
    () => options.filter((option) => option.isDefault).length,
    [options]
  );
  const popularCount = useMemo(
    () => options.filter((option) => option.isPopular).length,
    [options]
  );

  const reorder = useCallback(
    async (option: AdminTourOption, direction: -1 | 1) => {
      const currentIndex = options.findIndex((item) => item.id === option.id);
      const targetIndex = currentIndex + direction;

      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= options.length) {
        return;
      }

      const target = options[targetIndex];

      try {
        await Promise.all([
          tourOptionsAdminApi.update(tourId, option.id, { sortOrder: target.sortOrder }),
          tourOptionsAdminApi.update(tourId, target.id, { sortOrder: option.sortOrder }),
        ]);
        await loadOptions();
      } catch (error) {
        toast(error instanceof Error ? error.message : 'Failed to reorder options.', 'error');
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
          description={`Manage the sellable booking variants for ${tourTitle}.`}
          meta={
            <>
              <Badge variant="secondary">{options.length} options</Badge>
              <Badge variant="outline">{defaultCount} default</Badge>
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
              <Button asChild>
                <Link href={adminRoutes.tourOptionNew(tourId)}>
                  <Plus data-icon="inline-start" />
                  Add option
                </Link>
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
              label: 'Default options',
              value: defaultCount,
              hint: 'The option preselected for guests on the PDP',
            },
            {
              label: 'Popular options',
              value: popularCount,
              hint: 'Options flagged as highlighted choices',
            },
            {
              label: 'Scheduled variants',
              value: options.filter((option) => option.timeSlots.length > 0).length,
              hint: 'Options that define their own departure slots',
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
                    {option.isDefault ? <Badge variant="outline">Default</Badge> : null}
                    {option.isPopular ? <Badge variant="secondary">Popular</Badge> : null}
                    {option.reserveNowPay ? (
                      <Badge variant="outline">Reserve now pay later</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-500">
                    {option.description ||
                      'No description yet. Open the editor to finish the customer copy.'}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                    <Badge variant="outline">Order #{index + 1}</Badge>
                    <Badge variant="outline">Adult {option.price}</Badge>
                    {option.childPrice !== null ? (
                      <Badge variant="outline">Child {option.childPrice}</Badge>
                    ) : null}
                    <Badge variant="outline">{option.timeSlots.length} time slots</Badge>
                    <Badge variant="outline">{option.languages.length} languages</Badge>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={adminRoutes.tourOptionEdit(tourId, option.id)}>Edit</Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      href={`${adminRoutes.tourOptionNew(tourId)}?from=${encodeURIComponent(option.id)}`}
                    >
                      <Copy data-icon="inline-start" />
                      Duplicate
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void reorder(option, -1);
                    }}
                  >
                    <ArrowUp data-icon="inline-start" />
                    Up
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void reorder(option, 1);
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
                            await tourOptionsAdminApi.remove(tourId, option.id);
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
      {confirmDialog}
    </>
  );
}
