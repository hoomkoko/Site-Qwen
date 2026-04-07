'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { CalendarDays, Download, Mail, ShieldAlert } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/components/admin/screens/AdminScreenUtils';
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
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAdminBookingsQuery } from '@/features/admin/bookings/queries';
import { bookingsApi, toursApi, type AdminBookingRecord, type ApiBooking } from '@/lib/api-client';

function statusTone(status?: string | null) {
  switch (status) {
    case 'PAID':
    case 'CONFIRMED':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'PENDING':
      return 'border-amber-200 bg-amber-50 text-amber-700';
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

export default function BookingsPageClient() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [tourFilter, setTourFilter] = useState('all');
  const [upcomingFilter, setUpcomingFilter] = useState<'all' | 'today' | 'tomorrow'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [bookingIdFilter, setBookingIdFilter] = useState('');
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

    if (statusFilter !== 'all') {
      params.status = statusFilter;
    }

    if (paymentFilter !== 'all') {
      params.paymentStatus = paymentFilter;
    }

    if (tourFilter !== 'all') {
      params.tourId = tourFilter;
    }

    if (upcomingFilter !== 'all') {
      params.upcoming = upcomingFilter;
    }

    if (dateFrom) {
      params.dateFrom = dateFrom;
    }

    if (dateTo) {
      params.dateTo = dateTo;
    }

    if (bookingIdFilter.trim()) {
      params.bookingId = bookingIdFilter.trim();
    }

    if (searchQuery) {
      params.q = searchQuery;
    }

    return params;
  }, [
    bookingIdFilter,
    dateFrom,
    dateTo,
    page,
    paymentFilter,
    searchQuery,
    statusFilter,
    tourFilter,
    upcomingFilter,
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
                void bookingsApi
                  .updateStatus(row.original.id, 'PAID')
                  .then(async () => {
                    toast('Booking confirmed.', 'success');
                    await refreshBookings();
                  })
                  .catch(() => {
                    toast('Failed to confirm booking.', 'error');
                  });
              }}
            >
              Confirm
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void bookingsApi
                  .updateStatus(row.original.id, 'CANCELLED')
                  .then(async () => {
                    toast('Booking cancelled.', 'success');
                    await refreshBookings();
                  })
                  .catch(() => {
                    toast('Failed to cancel booking.', 'error');
                  });
              }}
            >
              Cancel
            </Button>
          </div>
        ),
      },
    ],
    [allSelectedOnPage, filteredBookings, formatPrice, refreshBookings, selectedIds]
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
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Booking Operations"
          description="Monitor booking flow, update operational statuses, and inspect customer details without leaving the queue."
          meta={
            <>
              <Badge variant="secondary">
                {bookingsQuery.data?.pagination?.total ?? 0} bookings
              </Badge>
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
        />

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

        <AdminFiltersBar>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setPage(1);
              setStatusFilter(value);
            }}
          >
            <SelectTrigger className="w-[11rem]">
              <SelectValue placeholder="Booking status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={paymentFilter}
            onValueChange={(value) => {
              setPage(1);
              setPaymentFilter(value);
            }}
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
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={tourFilter}
            onValueChange={(value) => {
              setPage(1);
              setTourFilter(value);
            }}
          >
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
            value={upcomingFilter}
            onValueChange={(value: 'all' | 'today' | 'tomorrow') => {
              setPage(1);
              setUpcomingFilter(value);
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
            value={dateFrom}
            onChange={(event) => {
              setPage(1);
              setDateFrom(event.target.value);
            }}
            className="w-[11rem]"
          />

          <Input
            type="date"
            value={dateTo}
            onChange={(event) => {
              setPage(1);
              setDateTo(event.target.value);
            }}
            className="w-[11rem]"
          />

          <Input
            value={bookingIdFilter}
            onChange={(event) => {
              setPage(1);
              setBookingIdFilter(event.target.value);
            }}
            placeholder="Booking ID"
            className="w-[12rem]"
          />
        </AdminFiltersBar>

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
                  void bulkUpdateStatus('', 'REFUNDED');
                }}
              >
                Mark refunded
              </Button>
            </>
          }
        />

        <Card>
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
      </section>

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
            <div className="flex w-full justify-end gap-2">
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
                  void bookingsApi
                    .updateStatus(selectedBooking.id, 'PAID')
                    .then(async () => {
                      toast('Booking confirmed.', 'success');
                      await refreshBookings();
                    })
                    .catch(() => {
                      toast('Failed to confirm booking.', 'error');
                    });
                }}
              >
                Confirm booking
              </Button>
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
                  {selectedBooking.isRisky ? (
                    <Badge className="border-rose-200 bg-rose-50 text-rose-700" variant="outline">
                      Payment risk
                    </Badge>
                  ) : null}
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
