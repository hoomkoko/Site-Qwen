'use client';

import { useState } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { Download, Eye } from 'lucide-react';

import { PaginationBar, exportCSV, matchesSearch } from './AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminBulkActionsBar,
  AdminDataTable,
  AdminEmptyState,
  AdminEntityDrawer,
  AdminFiltersBar,
  AdminPageHeader,
} from '@/features/admin/shared/components';
import { bookingsApi } from '@/lib/api-client';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  bookings: any[];
  bookingPage: number;
  bookingTotal: number;
  searchQuery: string;
  formatPrice: (n: number) => string;
  onPageChange: (p: number) => void;
  onReload: () => void;
}

const ALL_FILTER = 'ALL';
const BOOKING_STATUS_OPTIONS = ['PENDING', 'PAID', 'FAILED', 'CANCELLED'] as const;
const PAYMENT_STATUS_OPTIONS = ['PENDING', 'PAID', 'REFUNDED', 'FAILED', 'EXPIRED'] as const;

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function statusBadgeClass(value: string) {
  switch (value) {
    case 'PAID':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'FAILED':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'CANCELLED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    case 'REFUNDED':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    case 'EXPIRED':
      return 'border-orange-200 bg-orange-50 text-orange-700';
    case 'REFUND_PENDING':
      return 'border-violet-200 bg-violet-50 text-violet-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}

function withCurrentOption(options: readonly string[], currentValue?: string) {
  if (!currentValue || options.includes(currentValue)) {
    return [...options];
  }

  return [currentValue, ...options];
}

export default function BookingsScreen({
  bookings,
  bookingPage,
  bookingTotal,
  searchQuery,
  formatPrice,
  onPageChange,
  onReload,
}: Props) {
  const [statusFilter, setStatusFilter] = useState(ALL_FILTER);
  const [paymentFilter, setPaymentFilter] = useState(ALL_FILTER);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<any | null>(null);

  const changeStatus = async (id: string, status: string) => {
    try {
      await bookingsApi.updateStatus(id, status);
      toast(`Booking status updated to ${formatEnumLabel(status)}`, 'success');
      onReload();
    } catch {
      toast('Failed to update booking status', 'error');
    }
  };

  const changePayment = async (id: string, paymentStatus: string) => {
    try {
      await bookingsApi.updatePayment(id, paymentStatus);
      toast(`Payment status updated to ${formatEnumLabel(paymentStatus)}`, 'success');
      onReload();
    } catch {
      toast('Failed to update payment status', 'error');
    }
  };

  const bulkUpdate = async (status: string) => {
    if (!selected.size) {
      return;
    }

    try {
      await Promise.all([...selected].map((id) => bookingsApi.updateStatus(id, status)));
      toast(`${selected.size} bookings updated to ${formatEnumLabel(status)}`, 'success');
      setSelected(new Set());
      onReload();
    } catch {
      toast('Bulk update failed', 'error');
    }
  };

  const filteredBookings = bookings
    .filter((booking: any) =>
      matchesSearch(
        [
          booking.orderId || booking.id,
          booking.user?.name || '',
          booking.user?.email || '',
          booking.tour?.title || '',
        ].join(' '),
        searchQuery
      )
    )
    .filter((booking: any) => statusFilter === ALL_FILTER || booking.status === statusFilter)
    .filter(
      (booking: any) => paymentFilter === ALL_FILTER || booking.paymentStatus === paymentFilter
    );

  const visibleIds = filteredBookings.map((booking: any) => booking.id);
  const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  const columns: ColumnDef<any>[] = [
    {
      id: 'select',
      header: () => (
        <Checkbox
          checked={
            allChecked || (selected.size > 0 && visibleIds.length > 0 ? 'indeterminate' : false)
          }
          onCheckedChange={(checked) => {
            setSelected(checked ? new Set(visibleIds) : new Set());
          }}
          aria-label="Select visible bookings"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={selected.has(row.original.id)}
          onCheckedChange={(checked) => {
            setSelected((previous) => {
              const next = new Set(previous);

              if (checked) {
                next.add(row.original.id);
              } else {
                next.delete(row.original.id);
              }

              return next;
            });
          }}
          aria-label={`Select booking ${row.original.orderId ?? row.original.id}`}
        />
      ),
    },
    {
      header: 'Order / Customer',
      accessorKey: 'orderId',
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-slate-900">
            {row.original.orderId || `#${String(row.original.id).slice(-6)}`}
          </span>
          <div className="flex flex-col gap-0.5 text-xs text-slate-500">
            <span>{row.original.user?.name || 'Guest'}</span>
            <span>{row.original.user?.email || 'No email on file'}</span>
          </div>
        </div>
      ),
    },
    {
      header: 'Tour / Schedule',
      accessorKey: 'tour',
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <span className="font-medium text-slate-800">{row.original.tour?.title || '-'}</span>
          <span className="text-xs text-slate-500">
            {row.original.bookingDate
              ? new Date(row.original.bookingDate).toLocaleDateString()
              : 'No date selected'}
          </span>
        </div>
      ),
    },
    {
      header: 'Guests',
      id: 'guests',
      cell: ({ row }) => {
        const guestCount =
          (row.original.adultCount || 0) +
          (row.original.childCount || 0) +
          (row.original.infantCount || 0);

        return <span className="text-slate-600">{guestCount || '-'}</span>;
      },
    },
    {
      header: 'Total',
      accessorKey: 'totalPrice',
      cell: ({ row }) => (
        <span className="font-semibold text-slate-900">
          {formatPrice(row.original.totalPrice || 0)}
        </span>
      ),
    },
    {
      header: 'Payment',
      accessorKey: 'paymentStatus',
      cell: ({ row }) => {
        const currentValue = row.original.paymentStatus || 'PENDING';

        return (
          <Select
            value={currentValue}
            onValueChange={(nextValue) => {
              void changePayment(row.original.id, nextValue);
            }}
          >
            <SelectTrigger className="h-8 min-w-[9.5rem]">
              <SelectValue placeholder="Payment status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {withCurrentOption(PAYMENT_STATUS_OPTIONS, currentValue).map((option) => (
                  <SelectItem key={option} value={option}>
                    {formatEnumLabel(option)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        );
      },
    },
    {
      header: 'Booking status',
      accessorKey: 'status',
      cell: ({ row }) => {
        const currentValue = row.original.status || 'PENDING';

        return (
          <Select
            value={currentValue}
            onValueChange={(nextValue) => {
              void changeStatus(row.original.id, nextValue);
            }}
          >
            <SelectTrigger className="h-8 min-w-[9.5rem]">
              <SelectValue placeholder="Booking status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {withCurrentOption(BOOKING_STATUS_OPTIONS, currentValue).map((option) => (
                  <SelectItem key={option} value={option}>
                    {formatEnumLabel(option)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        );
      },
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <Button size="icon-sm" variant="ghost" onClick={() => setDetail(row.original)}>
          <Eye />
        </Button>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader
        title="Bookings"
        description="Review reservation flow, payment state, and operational exceptions from a shared table surface."
        meta={
          <>
            <Badge variant="secondary">{bookingTotal} total bookings</Badge>
            <Badge variant="outline">{filteredBookings.length} in current view</Badge>
            {searchQuery ? <Badge variant="outline">Search: {searchQuery}</Badge> : null}
          </>
        }
        actions={
          <Button
            variant="outline"
            onClick={() =>
              exportCSV(
                'bookings.csv',
                [
                  'Order',
                  'Customer',
                  'Email',
                  'Tour',
                  'Booking Date',
                  'Total',
                  'Payment Status',
                  'Booking Status',
                ],
                bookings.map((booking: any) => [
                  booking.orderId || booking.id,
                  booking.user?.name || '',
                  booking.user?.email || '',
                  booking.tour?.title || '',
                  booking.bookingDate ? new Date(booking.bookingDate).toLocaleDateString() : '',
                  booking.totalPrice || 0,
                  booking.paymentStatus || '',
                  booking.status || '',
                ])
              )
            }
          >
            <Download data-icon="inline-start" />
            Export CSV
          </Button>
        }
      />

      <AdminFiltersBar>
        <div className="w-full sm:w-[220px]">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by booking status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL_FILTER}>All booking statuses</SelectItem>
                {BOOKING_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {formatEnumLabel(option)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-[220px]">
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by payment status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL_FILTER}>All payment states</SelectItem>
                {PAYMENT_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {formatEnumLabel(option)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </AdminFiltersBar>

      <AdminBulkActionsBar
        count={selected.size}
        onClear={() => setSelected(new Set())}
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void bulkUpdate('PENDING')}>
              Mark Pending
            </Button>
            <Button size="sm" variant="outline" onClick={() => void bulkUpdate('PAID')}>
              Mark Paid
            </Button>
            <Button size="sm" variant="outline" onClick={() => void bulkUpdate('FAILED')}>
              Mark Failed
            </Button>
            <Button size="sm" variant="outline" onClick={() => void bulkUpdate('CANCELLED')}>
              Cancel
            </Button>
          </>
        }
      />

      {filteredBookings.length === 0 ? (
        <AdminEmptyState
          title="No bookings match this view"
          description="Try clearing one of the filters or adjusting the admin search query to bring reservations back into view."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <AdminDataTable columns={columns} data={filteredBookings} />
            <PaginationBar
              page={bookingPage}
              total={bookingTotal}
              perPage={25}
              onPageChange={onPageChange}
            />
          </CardContent>
        </Card>
      )}

      <AdminEntityDrawer
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) {
            setDetail(null);
          }
        }}
        title={
          detail ? detail.orderId || `Booking #${String(detail.id).slice(-6)}` : 'Booking details'
        }
        description={
          detail
            ? `${detail.user?.name || 'Guest'} - ${detail.tour?.title || 'Reservation details'}`
            : undefined
        }
        footer={
          <Button variant="outline" onClick={() => setDetail(null)}>
            Close
          </Button>
        }
      >
        {detail ? (
          <div className="flex flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-2">
              {[
                ['Customer', detail.user?.name || 'Guest'],
                ['Email', detail.user?.email || '-'],
                ['Phone', detail.user?.phone || '-'],
                ['Tour', detail.tour?.title || '-'],
                [
                  'Booking date',
                  detail.bookingDate ? new Date(detail.bookingDate).toLocaleDateString() : '-',
                ],
                ['Created', detail.createdAt ? new Date(detail.createdAt).toLocaleString() : '-'],
                [
                  'Guests',
                  String(
                    (detail.adultCount || 0) + (detail.childCount || 0) + (detail.infantCount || 0)
                  ),
                ],
                ['Total', formatPrice(detail.totalPrice || 0)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                    {label}
                  </p>
                  <p className="mt-2 text-sm font-medium text-slate-900">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 p-4">
                <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                  Booking status
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={statusBadgeClass(detail.status || 'PENDING')} variant="outline">
                    {formatEnumLabel(detail.status || 'PENDING')}
                  </Badge>
                </div>
                <Select
                  value={detail.status || 'PENDING'}
                  onValueChange={(nextValue) => {
                    void changeStatus(detail.id, nextValue);
                    setDetail((previous: any) =>
                      previous ? { ...previous, status: nextValue } : previous
                    );
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Update booking status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {withCurrentOption(BOOKING_STATUS_OPTIONS, detail.status).map((option) => (
                        <SelectItem key={option} value={option}>
                          {formatEnumLabel(option)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 p-4">
                <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                  Payment status
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={statusBadgeClass(detail.paymentStatus || 'PENDING')}
                    variant="outline"
                  >
                    {formatEnumLabel(detail.paymentStatus || 'PENDING')}
                  </Badge>
                </div>
                <Select
                  value={detail.paymentStatus || 'PENDING'}
                  onValueChange={(nextValue) => {
                    void changePayment(detail.id, nextValue);
                    setDetail((previous: any) =>
                      previous ? { ...previous, paymentStatus: nextValue } : previous
                    );
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Update payment status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {withCurrentOption(PAYMENT_STATUS_OPTIONS, detail.paymentStatus).map(
                        (option) => (
                          <SelectItem key={option} value={option}>
                            {formatEnumLabel(option)}
                          </SelectItem>
                        )
                      )}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        ) : null}
      </AdminEntityDrawer>
    </section>
  );
}
