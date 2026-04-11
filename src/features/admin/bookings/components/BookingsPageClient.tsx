'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import { useCurrency } from '@/context/CurrencyContext';
import {
  AdminDataTable,
  AdminErrorState,
  AdminListScaffold,
  AdminLoadingState,
} from '@/features/admin/shared/components';
import { BookingDetailDrawer } from '@/features/admin/bookings/components/BookingDetailDrawer';
import {
  BookingsBulkActionsSection,
  BookingsFiltersSection,
  BookingsStatsSection,
} from '@/features/admin/bookings/components/BookingsPageSections';
import {
  BOOKING_FILTER_DEFAULTS,
  paymentTone,
  statusTone,
  inferSource,
} from '@/features/admin/bookings/components/bookings-page-utils';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAdminBookingsQuery } from '@/features/admin/bookings/queries';
import { bookingsApi, toursApi, type AdminBookingRecord } from '@/lib/api-client';

export default function BookingsPageClient() {
  const { filters, page, setPage, setFilters } = useAdminUrlState({
    defaults: BOOKING_FILTER_DEFAULTS,
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();
  const searchQuery = useAdminSearchQuery();

  const bookingParams = useMemo(() => {
    const params: Record<string, string> = {
      limit: '25',
      page: String(page),
    };

    if (filters.status !== 'all') {
      params.status = filters.status;
    }

    if (filters.paymentStatus !== 'all') {
      params.paymentStatus = filters.paymentStatus;
    }

    if (filters.tourId !== 'all') {
      params.tourId = filters.tourId;
    }

    if (filters.upcoming !== 'all') {
      params.upcoming = filters.upcoming;
    }

    if (filters.dateFrom) {
      params.dateFrom = filters.dateFrom;
    }

    if (filters.dateTo) {
      params.dateTo = filters.dateTo;
    }

    if (filters.bookingId.trim()) {
      params.bookingId = filters.bookingId.trim();
    }

    if (searchQuery) {
      params.q = searchQuery;
    }

    return params;
  }, [
    filters.bookingId,
    filters.dateFrom,
    filters.dateTo,
    filters.paymentStatus,
    filters.status,
    filters.tourId,
    filters.upcoming,
    page,
    searchQuery,
  ]);

  const bookingsQuery = useAdminBookingsQuery(bookingParams);
  const toursQuery = useQuery({
    queryKey: ['admin', 'bookings', 'tour-filter'],
    queryFn: () => toursApi.list({ limit: '500', page: '1' }),
  });

  const refreshBookings = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.bookings.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  const bookings = useMemo(
    () => bookingsQuery.data?.bookings ?? [],
    [bookingsQuery.data?.bookings]
  );
  const filteredBookings = bookings;
  const tourOptions = toursQuery.data?.tours ?? [];

  const selectedBooking = useMemo(
    () => filteredBookings.find((booking) => booking.id === selectedBookingId) ?? null,
    [filteredBookings, selectedBookingId]
  );

  const allSelectedOnPage =
    filteredBookings.length > 0 &&
    filteredBookings.every((booking) => selectedIds.includes(booking.id));

  const bulkUpdateStatus = useCallback(
    async (status: string, paymentStatus?: string) => {
      try {
        await Promise.all(
          selectedIds.map((id) =>
            paymentStatus
              ? bookingsApi.updatePayment(id, paymentStatus)
              : bookingsApi.updateStatus(id, status)
          )
        );
        toast('Booking bulk action completed.', 'success');
        setSelectedIds([]);
        await refreshBookings();
      } catch {
        toast('Failed to update selected bookings.', 'error');
      }
    },
    [refreshBookings, selectedIds]
  );

  const updateSingleBookingStatus = useCallback(
    async (bookingId: string, status: string, successMessage = 'Booking updated.') => {
      try {
        await bookingsApi.updateStatus(bookingId, status);
        toast(successMessage, 'success');
        await refreshBookings();
      } catch {
        toast('Failed to update booking status.', 'error');
      }
    },
    [refreshBookings]
  );

  const updateSingleBookingPayment = useCallback(
    async (bookingId: string, paymentStatus: string, successMessage = 'Payment updated.') => {
      try {
        await bookingsApi.updatePayment(bookingId, paymentStatus);
        toast(successMessage, 'success');
        await refreshBookings();
      } catch {
        toast('Failed to update payment status.', 'error');
      }
    },
    [refreshBookings]
  );

  const resendBookingEmail = useCallback(
    async (bookingId: string) => {
      try {
        await bookingsApi.resendAdminEmail(bookingId);
        toast('Booking email resent.', 'success');
        await refreshBookings();
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to resend booking email.';
        toast(message, 'error');
      }
    },
    [refreshBookings]
  );

  const columns = useMemo<ColumnDef<AdminBookingRecord>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelectedOnPage}
            onCheckedChange={(value) => {
              setSelectedIds(value ? filteredBookings.map((booking) => booking.id) : []);
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selectedIds.includes(row.original.id)}
            onCheckedChange={(value) => {
              setSelectedIds((current) =>
                value
                  ? [...current, row.original.id]
                  : current.filter((id) => id !== row.original.id)
              );
            }}
          />
        ),
      },
      {
        header: 'Booking',
        accessorKey: 'id',
        cell: ({ row }) => (
          <div className="flex min-w-[14rem] flex-col gap-1">
            <span className="font-semibold text-slate-900">{row.original.id}</span>
            <span className="text-xs text-slate-500">
              {new Date(row.original.createdAt).toLocaleString()}
            </span>
            {row.original.bookingDate ? (
              <span className="text-xs text-slate-500">
                Travel {new Date(row.original.bookingDate).toLocaleDateString()}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        header: 'Customer',
        id: 'customer',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-slate-900">
              {row.original.user?.name || 'Guest booking'}
            </span>
            <span className="text-xs text-slate-500">{row.original.user?.email || 'No email'}</span>
            <span className="text-xs text-slate-500">{row.original.user?.phone || 'No phone'}</span>
          </div>
        ),
      },
      {
        header: 'Trip',
        id: 'trip',
        cell: ({ row }) => (
          <div className="flex min-w-[14rem] flex-col gap-1">
            <span className="font-medium text-slate-900">
              {row.original.tour?.title || 'Unknown tour'}
            </span>
            <span className="text-xs text-slate-500">
              {(row.original.adultCount ?? 0) +
                (row.original.childCount ?? 0) +
                (row.original.infantCount ?? 0)}{' '}
              pax
              {row.original.bookingDate
                ? ` - ${new Date(row.original.bookingDate).toLocaleDateString()}`
                : ''}
              {row.original.bookingTime ? ` at ${row.original.bookingTime}` : ''}
            </span>
          </div>
        ),
      },
      {
        header: 'Payment',
        id: 'payment',
        cell: ({ row }) => (
          <div className="flex flex-col gap-2">
            <span className="font-medium text-slate-900">
              {formatPrice(row.original.totalPrice ?? 0)}
            </span>
            <Badge className={paymentTone(row.original.paymentStatus)} variant="outline">
              {row.original.paymentStatus || 'UNPAID'}
            </Badge>
          </div>
        ),
      },
      {
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => (
          <div className="flex flex-col gap-2">
            <Badge className={statusTone(row.original.status)} variant="outline">
              {row.original.status}
            </Badge>
            <Badge variant="outline">
              {row.original.sourceChannel || inferSource(row.original)}
            </Badge>
          </div>
        ),
      },
      {
        header: 'Risk',
        id: 'risk',
        cell: ({ row }) => {
          const risky =
            row.original.isRisky ||
            row.original.paymentStatus === 'FAILED' ||
            row.original.status === 'CANCELLED';
          return (
            <Badge
              variant="outline"
              className={risky ? 'border-rose-200 bg-rose-50 text-rose-700' : ''}
            >
              {risky ? 'Watch' : 'Clear'}
            </Badge>
          );
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedBookingId(row.original.id);
              }}
            >
              Open
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void updateSingleBookingStatus(row.original.id, 'PAID', 'Booking confirmed.');
              }}
            >
              Confirm
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void updateSingleBookingStatus(row.original.id, 'CANCELLED', 'Booking cancelled.');
              }}
            >
              Cancel
            </Button>
          </div>
        ),
      },
    ],
    [allSelectedOnPage, filteredBookings, formatPrice, selectedIds, updateSingleBookingStatus]
  );

  if (bookingsQuery.isPending || toursQuery.isPending) {
    return <AdminLoadingState label="Loading bookings..." />;
  }

  if (bookingsQuery.error || toursQuery.error) {
    return (
      <AdminErrorState
        title="Bookings unavailable"
        message="The booking operations view could not be loaded."
        onRetry={() => {
          void refreshBookings();
        }}
      />
    );
  }

  return (
    <>
      <AdminListScaffold
        eyebrow="Revenue & Bookings"
        title="Booking Operations"
        description="Monitor booking flow, update operational statuses, and inspect customer details without leaving the queue."
        meta={
          <>
            <Badge variant="secondary">{bookingsQuery.data?.pagination?.total ?? 0} bookings</Badge>
            <Badge variant="outline">{filteredBookings.length} in current view</Badge>
          </>
        }
        actions={
          <Button
            variant="outline"
            onClick={() => {
              exportCSV(
                'bookings.csv',
                ['Booking ID', 'Customer', 'Tour', 'Total', 'Status', 'Payment Status'],
                filteredBookings.map((booking) => [
                  booking.id,
                  booking.user?.name || '',
                  booking.tour?.title || '',
                  String(booking.totalPrice ?? 0),
                  booking.status,
                  booking.paymentStatus || '',
                ])
              );
            }}
          >
            <Download data-icon="inline-start" />
            Export CSV
          </Button>
        }
        stats={
          <BookingsStatsSection
            failedPayments={bookingsQuery.data?.counts?.failedPayments ?? 0}
            paid={bookingsQuery.data?.counts?.paid ?? 0}
            pending={bookingsQuery.data?.counts?.pending ?? 0}
          />
        }
        filters={
          <BookingsFiltersSection
            filters={filters}
            onSetBookingId={(value) => setFilters({ bookingId: value })}
            onSetDateFrom={(value) => setFilters({ dateFrom: value })}
            onSetDateTo={(value) => setFilters({ dateTo: value })}
            onSetPaymentStatus={(value) => setFilters({ paymentStatus: value })}
            onSetStatus={(value) => setFilters({ status: value })}
            onSetTourId={(value) => setFilters({ tourId: value })}
            onSetUpcoming={(value) => setFilters({ upcoming: value })}
            tourOptions={tourOptions}
          />
        }
        bulkActions={
          <BookingsBulkActionsSection
            count={selectedIds.length}
            onCancel={() => {
              void bulkUpdateStatus('CANCELLED');
            }}
            onClear={() => setSelectedIds([])}
            onConfirm={() => {
              void bulkUpdateStatus('PAID');
            }}
            onMarkRefundPending={() => {
              void bulkUpdateStatus('REFUND_PENDING');
            }}
            onMarkRefunded={() => {
              void bulkUpdateStatus('', 'REFUNDED');
            }}
            onResendEmail={() => {
              void Promise.all(selectedIds.map((id) => bookingsApi.resendAdminEmail(id)))
                .then(async () => {
                  toast('Booking emails resent.', 'success');
                  await refreshBookings();
                })
                .catch((error) => {
                  const message =
                    error instanceof Error
                      ? error.message
                      : 'Failed to resend selected booking emails.';
                  toast(message, 'error');
                });
            }}
          />
        }
        table={
          <Card className="admin-panel-card">
            <CardContent className="p-0">
              <AdminDataTable
                columns={columns}
                data={filteredBookings}
                emptyMessage="No bookings match the current filters."
              />
              <PaginationBar
                page={page}
                total={bookingsQuery.data?.pagination?.total ?? 0}
                perPage={25}
                onPageChange={(nextPage) => {
                  setSelectedIds([]);
                  setPage(nextPage);
                }}
              />
            </CardContent>
          </Card>
        }
      />

      <BookingDetailDrawer
        formatPrice={formatPrice}
        onClose={() => setSelectedBookingId(null)}
        onConfirm={() => {
          if (!selectedBooking) {
            return;
          }

          void updateSingleBookingStatus(selectedBooking.id, 'PAID', 'Booking confirmed.');
        }}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedBookingId(null);
          }
        }}
        onRefundQueue={() => {
          if (!selectedBooking) {
            return;
          }

          void updateSingleBookingStatus(
            selectedBooking.id,
            'REFUND_PENDING',
            'Booking moved to refund queue.'
          );
        }}
        onResendEmail={() => {
          if (!selectedBooking) {
            return;
          }

          void resendBookingEmail(selectedBooking.id);
        }}
        onUpdatePaymentStatus={(value) => {
          if (!selectedBooking) {
            return;
          }

          void updateSingleBookingPayment(selectedBooking.id, value, 'Payment status updated.');
        }}
        onUpdateStatus={(value) => {
          if (!selectedBooking) {
            return;
          }

          void updateSingleBookingStatus(selectedBooking.id, value, 'Booking status updated.');
        }}
        selectedBooking={selectedBooking}
      />
    </>
  );
}
