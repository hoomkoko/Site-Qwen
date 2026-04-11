'use client';

import { CalendarDays, Mail, ShieldAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  AdminFiltersBar,
  AdminStatsStrip,
} from '@/features/admin/shared/components';

type BookingsFiltersState = {
  bookingId: string;
  dateFrom: string;
  dateTo: string;
  paymentStatus: string;
  status: string;
  tourId: string;
  upcoming: string;
};

type TourOption = {
  id: string;
  title: string;
};

export function BookingsStatsSection({
  failedPayments,
  paid,
  pending,
}: {
  failedPayments: number;
  paid: number;
  pending: number;
}) {
  return (
    <AdminStatsStrip
      items={[
        {
          label: 'Pending',
          value: pending,
          icon: CalendarDays,
          hint: 'Bookings still waiting for action',
        },
        {
          label: 'Paid',
          value: paid,
          icon: Mail,
          hint: 'Bookings with captured payment',
        },
        {
          label: 'Risk',
          value: failedPayments,
          icon: ShieldAlert,
          hint: 'Failed payment records in current view',
        },
      ]}
    />
  );
}

export function BookingsFiltersSection({
  filters,
  onSetBookingId,
  onSetDateFrom,
  onSetDateTo,
  onSetPaymentStatus,
  onSetStatus,
  onSetTourId,
  onSetUpcoming,
  tourOptions,
}: {
  filters: BookingsFiltersState;
  onSetBookingId: (value: string) => void;
  onSetDateFrom: (value: string) => void;
  onSetDateTo: (value: string) => void;
  onSetPaymentStatus: (value: string) => void;
  onSetStatus: (value: string) => void;
  onSetTourId: (value: string) => void;
  onSetUpcoming: (value: 'all' | 'today' | 'tomorrow') => void;
  tourOptions: TourOption[];
}) {
  return (
    <AdminFiltersBar>
      <Select value={filters.status} onValueChange={onSetStatus}>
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

      <Select value={filters.paymentStatus} onValueChange={onSetPaymentStatus}>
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

      <Select value={filters.tourId} onValueChange={onSetTourId}>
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

      <Select value={filters.upcoming} onValueChange={onSetUpcoming}>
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
        onChange={(event) => onSetDateFrom(event.target.value)}
        className="w-[11rem]"
      />

      <Input
        type="date"
        value={filters.dateTo}
        onChange={(event) => onSetDateTo(event.target.value)}
        className="w-[11rem]"
      />

      <Input
        value={filters.bookingId}
        onChange={(event) => onSetBookingId(event.target.value)}
        placeholder="Booking ID"
        className="w-[12rem]"
      />
    </AdminFiltersBar>
  );
}

export function BookingsBulkActionsSection({
  count,
  onCancel,
  onClear,
  onConfirm,
  onMarkRefundPending,
  onMarkRefunded,
  onResendEmail,
}: {
  count: number;
  onCancel: () => void;
  onClear: () => void;
  onConfirm: () => void;
  onMarkRefundPending: () => void;
  onMarkRefunded: () => void;
  onResendEmail: () => void;
}) {
  return (
    <AdminBulkActionsBar
      count={count}
      onClear={onClear}
      actions={
        <>
          <Button size="sm" onClick={onConfirm}>
            Confirm
          </Button>
          <Button size="sm" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" variant="outline" onClick={onMarkRefundPending}>
            Mark refund pending
          </Button>
          <Button size="sm" variant="outline" onClick={onMarkRefunded}>
            Mark refunded
          </Button>
          <Button size="sm" variant="outline" onClick={onResendEmail}>
            Resend email
          </Button>
        </>
      }
    />
  );
}
