'use server';

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';

function revalidateBookingViews(bookingId?: string) {
  revalidatePath('/bookings');
  if (bookingId) {
    revalidatePath(`/bookings/${bookingId}`);
  }
}

export async function confirmBookingAction(formData: FormData): Promise<void> {
  await requireSuperAdminSession();
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/confirm`, { method: 'POST' });
    revalidateBookingViews(bookingId);
  } catch (error) {
    console.error('confirmBookingAction failed', { bookingId, error });
  }
}

export async function cancelBookingAction(formData: FormData): Promise<void> {
  await requireSuperAdminSession();
  const bookingId = String(formData.get('bookingId') ?? '');
  const reason = String(formData.get('reason') ?? 'Cancelled by super-admin');

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    revalidateBookingViews(bookingId);
  } catch (error) {
    console.error('cancelBookingAction failed', { bookingId, error });
  }
}

export async function resendConfirmationAction(formData: FormData): Promise<void> {
  await requireSuperAdminSession();
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/resend-confirmation`, {
      method: 'POST',
    });
    revalidateBookingViews(bookingId);
  } catch (error) {
    console.error('resendConfirmationAction failed', { bookingId, error });
  }
}

export async function flagBookingAction(formData: FormData): Promise<void> {
  await requireSuperAdminSession();
  const bookingId = String(formData.get('bookingId') ?? '');
  const flagged = formData.get('flagged') === 'true';

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/flag`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flagged }),
    });
    revalidateBookingViews(bookingId);
  } catch (error) {
    console.error('flagBookingAction failed', { bookingId, flagged, error });
  }
}

export async function batchConfirmBookingsAction(formData: FormData): Promise<void> {
  await requireSuperAdminSession();
  const ids = formData
    .getAll('bookingId')
    .map((id) => String(id).trim())
    .filter(Boolean);

  if (!ids.length) {
    return;
  }

  try {
    await Promise.all(
      ids.map((id) => fetchAdminGateway(`/api/admin/bookings/${id}/confirm`, { method: 'POST' }))
    );
    revalidateBookingViews();
  } catch (error) {
    console.error('batchConfirmBookingsAction failed', { ids, error });
  }
}
