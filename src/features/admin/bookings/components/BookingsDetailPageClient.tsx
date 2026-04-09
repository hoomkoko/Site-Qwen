'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Mail, Phone, Calendar } from 'lucide-react';

import { bookingsApi } from '@/lib/api-client';
import {
  AdminPageHeader,
  AdminLoadingState,
  AdminErrorState,
} from '@/features/admin/shared/components';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function statusBadge(status: string) {
  const tones: Record<string, string> = {
    PENDING: 'border-yellow-300 bg-yellow-50 text-yellow-700',
    CONFIRMED: 'border-green-300 bg-green-50 text-green-700',
    CANCELLED: 'border-red-300 bg-red-50 text-red-700',
    COMPLETED: 'border-blue-300 bg-blue-50 text-blue-700',
  };
  return (
    <Badge variant="outline" className={tones[status] ?? 'text-muted-foreground'}>
      {status}
    </Badge>
  );
}

function paymentBadge(status: string) {
  const tones: Record<string, string> = {
    PAID: 'border-green-300 bg-green-50 text-green-700',
    PENDING: 'border-yellow-300 bg-yellow-50 text-yellow-700',
    REFUNDED: 'border-blue-300 bg-blue-50 text-blue-700',
    FAILED: 'border-red-300 bg-red-50 text-red-700',
  };
  return (
    <Badge variant="outline" className={tones[status] ?? 'text-muted-foreground'}>
      {status}
    </Badge>
  );
}

export default function BookingsDetailPageClient({ bookingId }: { bookingId: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'bookings', 'detail', bookingId],
    queryFn: () => bookingsApi.get(bookingId),
    enabled: !!bookingId,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader title="Booking Detail" description="Loading…" />
        <AdminLoadingState />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader title="Booking Detail" />
        <AdminErrorState message="Could not load this booking. It may have been deleted or you may not have access." />
      </div>
    );
  }

  const booking = data ?? null;

  if (!booking) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader title="Booking Detail" description="No booking found" />
        <AdminErrorState message="Could not find this booking record." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={`Booking ${booking.id?.slice(0, 8) ?? bookingId}`}
        description={`Created ${booking.createdAt ? new Date(booking.createdAt).toLocaleString() : 'unknown'}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/admin/bookings">
              <ArrowLeft className="mr-1 size-4" />
              Back to bookings
            </Link>
          </Button>
        }
      />

      {/* Status row */}
      <div className="flex flex-wrap items-center gap-3">
        {statusBadge(booking.status ?? 'UNKNOWN')}
        {paymentBadge(booking.paymentStatus ?? 'UNKNOWN')}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Customer Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="font-medium">{booking.user?.name ?? 'Guest'}</div>
            {booking.user?.email && (
              <div className="text-muted-foreground flex items-center gap-2">
                <Mail className="size-3.5 shrink-0" />
                {booking.user.email}
              </div>
            )}
            {booking.user?.phone && (
              <div className="text-muted-foreground flex items-center gap-2">
                <Phone className="size-3.5 shrink-0" />
                {booking.user.phone}
              </div>
            )}
            {booking.user?.isGuest && (
              <Badge variant="outline" className="text-muted-foreground self-start">
                Guest booking
              </Badge>
            )}
          </CardContent>
        </Card>

        {/* Tour Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tour</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="font-medium">{booking.tour?.title ?? 'Unknown tour'}</div>
            {booking.bookingDate && (
              <div className="text-muted-foreground flex items-center gap-2">
                <Calendar className="size-3.5 shrink-0" />
                {new Date(booking.bookingDate).toLocaleDateString()}
              </div>
            )}
            {booking.adultCount != null && (
              <div className="text-muted-foreground">
                {booking.adultCount} adult{booking.adultCount !== 1 ? 's' : ''}
                {booking.childCount && booking.childCount > 0
                  ? `, ${booking.childCount} child${booking.childCount !== 1 ? 'ren' : ''}`
                  : ''}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="text-lg font-semibold">
              {booking.totalPrice != null ? Number(booking.totalPrice).toFixed(2) : '—'}
            </div>
            {booking.promoCode && (
              <div className="text-muted-foreground">Promo: {booking.promoCode}</div>
            )}
            {booking.bookingOption && (
              <div className="text-muted-foreground">Option: {booking.bookingOption.label}</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Raw JSON for debugging */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Raw Data</CardTitle>
          <CardDescription>Full booking JSON for developer reference.</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted max-h-96 overflow-auto rounded-lg p-4 text-xs">
            {JSON.stringify(booking, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
