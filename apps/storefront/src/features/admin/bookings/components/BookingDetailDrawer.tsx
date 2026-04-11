'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminEntityDrawer } from '@/features/admin/shared/components';
import {
  BOOKING_STATUS_OPTIONS,
  formatDateTime,
  inferSource,
  PAYMENT_STATUS_OPTIONS,
  paymentTone,
  statusTone,
} from '@/features/admin/bookings/components/bookings-page-utils';
import type { AdminBookingRecord } from '@/lib/api-client';

export function BookingDetailDrawer({
  formatPrice,
  onClose,
  onConfirm,
  onOpenChange,
  onRefundQueue,
  onResendEmail,
  onUpdatePaymentStatus,
  onUpdateStatus,
  selectedBooking,
}: {
  formatPrice: (value: number) => string;
  onClose: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  onRefundQueue: () => void;
  onResendEmail: () => void;
  onUpdatePaymentStatus: (value: string) => void;
  onUpdateStatus: (value: string) => void;
  selectedBooking: AdminBookingRecord | null;
}) {
  return (
    <AdminEntityDrawer
      open={Boolean(selectedBooking)}
      onOpenChange={onOpenChange}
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
              <Button variant="outline" onClick={onResendEmail}>
                Resend email
              </Button>
              <Button variant="outline" onClick={onRefundQueue}>
                Refund queue
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button onClick={onConfirm}>Confirm booking</Button>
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
              <p className="text-sm text-slate-500">{selectedBooking.user?.email || 'No email'}</p>
              <p className="text-sm text-slate-500">{selectedBooking.user?.phone || 'No phone'}</p>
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
                <Select value={selectedBooking.status || 'PENDING'} onValueChange={onUpdateStatus}>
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
                  onValueChange={onUpdatePaymentStatus}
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
                        <p className="mt-2 text-xs text-rose-600">{communication.failureReason}</p>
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
  );
}
