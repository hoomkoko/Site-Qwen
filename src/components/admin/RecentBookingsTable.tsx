'use client';

import { useMemo } from 'react';
import { type ColumnDef } from '@tanstack/react-table';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminDataTable } from '@/features/admin/shared/components/AdminDataTable';
import type { ApiBooking } from '@/lib/api-client';

const BOOKING_STATUS_OPTIONS = ['PENDING', 'PAID', 'FAILED', 'CANCELLED'] as const;

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function withCurrentOption(options: readonly string[], currentValue?: string) {
  if (!currentValue || options.includes(currentValue)) {
    return [...options];
  }

  return [currentValue, ...options];
}

interface RecentBookingsTableProps {
  bookings: ApiBooking[];
  formatPrice: (price: number) => string;
  onStatusChange: (id: string, status: string) => void;
  onViewAll: () => void;
}

export default function RecentBookingsTable({
  bookings,
  formatPrice,
  onStatusChange,
  onViewAll,
}: RecentBookingsTableProps) {
  const columns = useMemo<ColumnDef<ApiBooking>[]>(
    () => [
      {
        header: 'Order / Customer',
        accessorKey: 'id',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-slate-900">{`#${String(row.original.id).slice(-6)}`}</span>
            <span className="text-xs text-slate-500">{row.original.user?.name || 'Guest'}</span>
          </div>
        ),
      },
      {
        header: 'Tour',
        accessorKey: 'tour',
        cell: ({ row }) => (
          <span className="font-medium text-slate-800">
            {row.original.tour?.title || 'Unknown'}
          </span>
        ),
      },
      {
        header: 'Date',
        accessorKey: 'bookingDate',
        cell: ({ row }) => (
          <span className="text-slate-600">
            {row.original.bookingDate
              ? new Date(row.original.bookingDate).toLocaleDateString()
              : 'N/A'}
          </span>
        ),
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
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => {
          const currentValue = row.original.status || 'PENDING';

          return (
            <Select
              value={currentValue}
              onValueChange={(nextValue) => {
                onStatusChange(row.original.id, nextValue);
              }}
            >
              <SelectTrigger className="h-8 min-w-[9rem]">
                <SelectValue placeholder="Update status" />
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
    ],
    [formatPrice, onStatusChange]
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-slate-100">
        <CardTitle className="text-base">Recent Bookings</CardTitle>
        <Button variant="link" size="sm" className="h-auto p-0" onClick={onViewAll}>
          View all
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <AdminDataTable
          columns={columns}
          data={bookings.slice(0, 5)}
          emptyMessage="No bookings found."
        />
      </CardContent>
    </Card>
  );
}
