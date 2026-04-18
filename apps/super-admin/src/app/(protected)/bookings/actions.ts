'use server';

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

function revalidateBookingSurfaces(bookingId?: string) {
  revalidatePath('/dashboard');
  revalidatePath('/bookings');
  if (bookingId) {
    revalidatePath(`/bookings/${bookingId}`);
  }
}

export async function confirmBookingFormAction(formData: FormData): Promise<void> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'PAID' }),
    });
    revalidateBookingSurfaces(bookingId);
  } catch (error) {
    console.error('confirmBookingFormAction failed', { bookingId, error });
  }
}

export async function undoConfirmationFormAction(formData: FormData): Promise<void> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'PENDING' }),
    });
    revalidateBookingSurfaces(bookingId);
  } catch (error) {
    console.error('undoConfirmationFormAction failed', { bookingId, error });
  }
}

export async function cancelBookingFormAction(formData: FormData): Promise<void> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');
  const reason = String(formData.get('reason') ?? 'Cancelled by super-admin');

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'CANCELLED', reason }),
    });
    revalidateBookingSurfaces(bookingId);
  } catch (error) {
    console.error('cancelBookingFormAction failed', { bookingId, error });
  }
}

export async function resendConfirmationFormAction(formData: FormData): Promise<void> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return;
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/resend-email`, {
      method: 'POST',
    });
    revalidateBookingSurfaces(bookingId);
  } catch (error) {
    console.error('resendConfirmationFormAction failed', { bookingId, error });
  }
}

export async function flagBookingFormAction(formData: FormData): Promise<void> {
  await requireSuperAdminSurfaceAccess('bookings');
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
    revalidateBookingSurfaces(bookingId);
  } catch (error) {
    console.error('flagBookingFormAction failed', { bookingId, flagged, error });
  }
}

export async function batchConfirmBookingsFormAction(formData: FormData): Promise<void> {
  await requireSuperAdminSurfaceAccess('bookings');
  const ids = formData
    .getAll('bookingId')
    .map((id) => String(id).trim())
    .filter(Boolean);

  if (!ids.length) {
    return;
  }

  try {
    await Promise.all(
      ids.map((id) =>
        fetchAdminGateway(`/api/bookings/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'PAID' }),
        })
      )
    );
    revalidateBookingSurfaces();
  } catch (error) {
    console.error('batchConfirmBookingsFormAction failed', { ids, error });
  }
}

export async function batchFlagBookingsFormAction(formData: FormData): Promise<void> {
  await requireSuperAdminSurfaceAccess('bookings');
  const ids = formData
    .getAll('bookingId')
    .map((id) => String(id).trim())
    .filter(Boolean);
  const flagged = formData.get('flagged') !== 'false';

  if (!ids.length) {
    return;
  }

  try {
    await Promise.all(
      ids.map((id) =>
        fetchAdminGateway(`/api/admin/bookings/${id}/flag`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ flagged }),
        })
      )
    );
    revalidateBookingSurfaces();
  } catch (error) {
    console.error('batchFlagBookingsFormAction failed', { ids, flagged, error });
  }
}
