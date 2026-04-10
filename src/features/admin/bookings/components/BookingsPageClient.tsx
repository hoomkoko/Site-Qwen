'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { CalendarDays, Download, Mail, ShieldAlert } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCurrency } from '@/context/CurrencyContext';
import {
  AdminBulkActionsBar,
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminListScaffold,
  AdminLoadingState,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAdminBookingsQuery } from '@/features/admin/bookings/queries';
import { bookingsApi, toursApi, type AdminBookingRecord, type ApiBooking } from '@/lib/api-client';

const BOOKING_FILTER_DEFAULTS = {
  status: 'all',
  paymentStatus: 'all',
  tourId: 'all',
  upcoming: 'all',
  dateFrom: '',
  dateTo: '',
  bookingId: '',
};

const BOOKING_STATUS_OPTIONS = [
  'PENDING',
  'PAID',
  'FAILED',
  'EXPIRED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
] as const;

const PAYMENT_STATUS_OPTIONS = ['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'EXPIRED'] as const;

function statusTone(status?: string | null) {
  switch (status) {
    case 'PAID':
    case 'CONFIRMED':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'PENDING':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'REFUND_PENDING':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    case 'REFUNDED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    case 'FAILED':
    case 'EXPIRED':
    case 'CANCELLED':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

function paymentTone(status?: string | null) {
  switch (status) {
    case 'PAID':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'FAILED':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'REFUNDED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    case 'EXPIRED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}

function inferSource(booking: ApiBooking) {
  if (booking.promoCode) {
    return 'Promo';
  }

  if (booking.userId) {
    return 'Account';
  }

  return 'Direct';
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return 'Not recorded';
  }

  return new Date(value).toLocaleString();
}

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
          <AdminStatsStrip
            items={[
              {
                label: 'Pending',
                value: bookingsQuery.data?.counts?.pending ?? 0,
                icon: CalendarDays,
                hint: 'Bookings still waiting for action',
              },
              {
                label: 'Paid',
                value: bookingsQuery.data?.counts?.paid ?? 0,
                icon: Mail,
                hint: 'Bookings with captured payment',
              },
              {
                label: 'Risk',
                value: bookingsQuery.data?.counts?.failedPayments ?? 0,
                icon: ShieldAlert,
                hint: 'Failed payment records in current view',
              },
            ]}
          />
        }
        filters={
          <AdminFiltersBar>
            <Select value={filters.status} onValueChange={(value) => setFilters({ status: value })}>
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Booking status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="PAID">Paid</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  <SelectItem value="REFUND_PENDING">Refund pending</SelectItem>
                  <SelectItem value="REFUNDED">Refunded</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select
              value={filters.paymentStatus}
              onValueChange={(value) => setFilters({ paymentStatus: value })}
            >
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Payment status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All payments</SelectItem>
                  <SelectItem value="PAID">Paid</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="REFUNDED">Refunded</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select value={filters.tourId} onValueChange={(value) => setFilters({ tourId: value })}>
              <SelectTrigger className="w-[14rem]">
                <SelectValue placeholder="Tour" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All tours</SelectItem>
                  {tourOptions.map((tour) => (
                    <SelectItem key={tour.id} value={tour.id}>
                      {tour.title}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={filters.upcoming}
              onValueChange={(value: 'all' | 'today' | 'tomorrow') => {
                setFilters({ upcoming: value });
              }}
            >
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Upcoming" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All dates</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="tomorrow">Tomorrow</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(event) => setFilters({ dateFrom: event.target.value })}
              className="w-[11rem]"
            />

            <Input
              type="date"
              value={filters.dateTo}
              onChange={(event) => setFilters({ dateTo: event.target.value })}
              className="w-[11rem]"
            />

            <Input
              value={filters.bookingId}
              onChange={(event) => setFilters({ bookingId: event.target.value })}
              placeholder="Booking ID"
              className="w-[12rem]"
            />
          </AdminFiltersBar>
        }
        bulkActions={
          <AdminBulkActionsBar
            count={selectedIds.length}
            onClear={() => setSelectedIds([])}
            actions={
              <>
                <Button
                  size="sm"
                  onClick={() => {
                    void bulkUpdateStatus('PAID');
                  }}
                >
                  Confirm
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void bulkUpdateStatus('CANCELLED');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void bulkUpdateStatus('REFUND_PENDING');
                  }}
                >
                  Mark refund pending
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void bulkUpdateStatus('', 'REFUNDED');
                  }}
                >
                  Mark refunded
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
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
                >
                  Resend email
                </Button>
              </>
            }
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

      <AdminEntityDrawer
        open={Boolean(selectedBooking)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedBookingId(null);
          }
        }}
        title={selectedBooking ? `Booking ${selectedBooking.id}` : 'Booking details'}
        description="Inspect customer context and take fast operational actions."
        footer={
          selectedBooking ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {selectedBooking.user?.email ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      window.open(`mailto:${selectedBooking.user?.email}`, '_self');
                    }}
                  >
                    Email customer
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  onClick={() => {
                    void resendBookingEmail(selectedBooking.id);
                  }}
                >
                  Resend email
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    void updateSingleBookingStatus(
                      selectedBooking.id,
                      'REFUND_PENDING',
                      'Booking moved to refund queue.'
                    );
                  }}
                >
                  Refund queue
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedBookingId(null);
                  }}
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    void updateSingleBookingStatus(
                      selectedBooking.id,
                      'PAID',
                      'Booking confirmed.'
                    );
                  }}
                >
                  Confirm booking
                </Button>
              </div>
            </div>
          ) : undefined
        }
      >
        {selectedBooking ? (
          <div className="grid gap-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Customer</p>
                <p className="mt-2 font-semibold text-slate-900">
                  {selectedBooking.user?.name || 'Guest booking'}
                </p>
                <p className="text-sm text-slate-500">
                  {selectedBooking.user?.email || 'No email'}
                </p>
                <p className="text-sm text-slate-500">
                  {selectedBooking.user?.phone || 'No phone'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Trip</p>
                <p className="mt-2 font-semibold text-slate-900">
                  {selectedBooking.tour?.title || 'Unknown tour'}
                </p>
                <p className="text-sm text-slate-500">
                  {selectedBooking.bookingDate
                    ? new Date(selectedBooking.bookingDate).toLocaleDateString()
                    : 'Date not set'}
                  {selectedBooking.bookingTime ? ` at ${selectedBooking.bookingTime}` : ''}
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Pax mix</p>
                <p className="mt-2 text-sm text-slate-700">
                  {selectedBooking.adultCount} adults, {selectedBooking.childCount} children,{' '}
                  {selectedBooking.infantCount ?? 0} infants
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Payment</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {formatPrice(selectedBooking.totalPrice ?? 0)}
                </p>
                <Badge className={paymentTone(selectedBooking.paymentStatus)} variant="outline">
                  {selectedBooking.paymentStatus || 'UNPAID'}
                </Badge>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Status</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge className={statusTone(selectedBooking.status)} variant="outline">
                    {selectedBooking.status}
                  </Badge>
                  <Badge variant="outline">
                    {selectedBooking.sourceChannel || inferSource(selectedBooking)}
                  </Badge>
                  {selectedBooking.promoCode ? (
                    <Badge variant="outline">Promo {selectedBooking.promoCode}</Badge>
                  ) : null}
                  {selectedBooking.isRisky ? (
                    <Badge className="border-rose-200 bg-rose-50 text-rose-700" variant="outline">
                      Payment risk
                    </Badge>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Booking status</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge className={statusTone(selectedBooking.status)} variant="outline">
                    {selectedBooking.status}
                  </Badge>
                </div>
                <div className="mt-4">
                  <Select
                    value={selectedBooking.status || 'PENDING'}
                    onValueChange={(value) => {
                      void updateSingleBookingStatus(
                        selectedBooking.id,
                        value,
                        'Booking status updated.'
                      );
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Update booking status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {BOOKING_STATUS_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option.replace('_', ' ')}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Payment status</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge className={paymentTone(selectedBooking.paymentStatus)} variant="outline">
                    {selectedBooking.paymentStatus || 'PENDING'}
                  </Badge>
                </div>
                <div className="mt-4">
                  <Select
                    value={selectedBooking.paymentStatus || 'PENDING'}
                    onValueChange={(value) => {
                      void updateSingleBookingPayment(
                        selectedBooking.id,
                        value,
                        'Payment status updated.'
                      );
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Update payment status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {PAYMENT_STATUS_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option.replace('_', ' ')}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Communications</p>
                <p className="mt-2 text-sm text-slate-700">
                  {selectedBooking.communicationCount ?? 0} queued or sent emails
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Refund history</p>
                <p className="mt-2 text-sm text-slate-700">
                  {selectedBooking.refundCount ?? 0} refund event
                  {(selectedBooking.refundCount ?? 0) === 1 ? '' : 's'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Fraud watch</p>
                <p className="mt-2 text-sm text-slate-700">
                  {selectedBooking.fraudEventCount ?? 0} flagged fraud signals
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Refund requests</p>
                {selectedBooking.refunds && selectedBooking.refunds.length > 0 ? (
                  <div className="mt-3 grid gap-3">
                    {selectedBooking.refunds.map((refund) => (
                      <div key={refund.id} className="rounded-2xl bg-slate-50 p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="outline">{refund.status || 'PENDING'}</Badge>
                          <span className="font-medium text-slate-900">
                            {refund.amount !== undefined
                              ? formatPrice(refund.amount)
                              : 'Amount pending'}
                          </span>
                        </div>
                        <p className="mt-2 text-slate-600">
                          {refund.reason || 'No refund reason recorded.'}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">
                          Created {formatDateTime(refund.createdAt)}
                          {refund.processedAt
                            ? ` - processed ${formatDateTime(refund.processedAt)}`
                            : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">No refund events recorded yet.</p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">
                  Communication history
                </p>
                {selectedBooking.communications && selectedBooking.communications.length > 0 ? (
                  <div className="mt-3 grid gap-3">
                    {selectedBooking.communications.map((communication) => (
                      <div key={communication.id} className="rounded-2xl bg-slate-50 p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-slate-900">
                            {communication.template || 'booking-update'}
                          </span>
                          <Badge variant="outline">{communication.status || 'PENDING'}</Badge>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                          Scheduled {formatDateTime(communication.scheduledFor)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {communication.sentAt
                            ? `Sent ${formatDateTime(communication.sentAt)}`
                            : 'Not sent yet'}
                        </p>
                        {communication.failureReason ? (
                          <p className="mt-2 text-xs text-rose-600">
                            {communication.failureReason}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">No email timeline recorded yet.</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Payment timeline</p>
                <div className="mt-3 grid gap-2 text-sm text-slate-700">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">Booking created</span>
                    <span className="text-right text-slate-500">
                      {formatDateTime(selectedBooking.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">Payment status</span>
                    <span className="text-right text-slate-500">
                      {selectedBooking.paymentStatus || 'PENDING'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">Promo code</span>
                    <span className="text-right text-slate-500">
                      {selectedBooking.promoCode || 'None'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">Channel</span>
                    <span className="text-right text-slate-500">
                      {selectedBooking.sourceChannel || inferSource(selectedBooking)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Risk insights</p>
                <div className="mt-3 grid gap-2 text-sm text-slate-700">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">Payment failure watch</span>
                    <span className="text-right text-slate-500">
                      {selectedBooking.paymentStatus === 'FAILED' ? 'Flagged' : 'Clear'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">Refund queue</span>
                    <span className="text-right text-slate-500">
                      {selectedBooking.refunds?.some((refund) => refund.status === 'PENDING')
                        ? 'Pending review'
                        : 'Clear'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">Fraud events</span>
                    <span className="text-right text-slate-500">
                      {selectedBooking.fraudEventCount ?? 0}
                    </span>
                  </div>
                </div>
                {selectedBooking.fraudEvents && selectedBooking.fraudEvents.length > 0 ? (
                  <div className="mt-4 grid gap-3">
                    {selectedBooking.fraudEvents.map((event) => (
                      <div
                        key={event.id}
                        className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-700"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold">
                            {event.action || 'SUSPICIOUS_BOOKING'}
                          </span>
                          <span>Risk {event.riskScore ?? 0}</span>
                        </div>
                        <p className="mt-2 text-xs">
                          {(event.reasons ?? []).join(', ') || 'No reasons recorded.'}
                        </p>
                        <p className="mt-2 text-xs text-rose-600">
                          {event.blocked ? 'Blocked event' : 'Observed'} -{' '}
                          {formatDateTime(event.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    No fraud signals recorded for this customer.
                  </p>
                )}
              </div>
            </div>

            {selectedBooking.bookingAnswers ? (
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Booking answers</p>
                <div className="mt-3 grid gap-2 text-sm text-slate-700">
                  {Object.entries(selectedBooking.bookingAnswers).map(([key, value]) => (
                    <div key={key} className="flex flex-wrap items-start justify-between gap-2">
                      <span className="font-medium text-slate-900">{key}</span>
                      <span className="text-right text-slate-600">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </AdminEntityDrawer>
    </>
  );
}
