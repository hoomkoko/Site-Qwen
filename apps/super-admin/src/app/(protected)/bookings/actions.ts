'use server';

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';
import {
  actionResultFromError,
  errorActionResult,
  successActionResult,
  type ServerActionResult,
} from '@/lib/server-action-result';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';

function revalidateBookingSurfaces(bookingId?: string) {
  revalidatePath('/dashboard');
  revalidatePath('/bookings');
  if (bookingId) {
    revalidatePath(`/bookings/${bookingId}`);
  }
}

export async function confirmBookingActionResult(formData: FormData): Promise<ServerActionResult> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return errorActionResult('Booking id is required.', 'missing_booking_id');
  }

  try {
    await fetchAdminGateway(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'PAID' }),
    });
    revalidateBookingSurfaces(bookingId);
    return successActionResult('Booking confirmed.');
  } catch (error) {
    return actionResultFromError(error, 'Unable to confirm this booking.', 'confirm_failed');
  }
}

export async function confirmBookingFormAction(formData: FormData): Promise<void> {
  await confirmBookingActionResult(formData);
}

export async function undoConfirmationActionResult(
  formData: FormData
): Promise<ServerActionResult> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return errorActionResult('Booking id is required.', 'missing_booking_id');
  }

  try {
    await fetchAdminGateway(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'PENDING' }),
    });
    revalidateBookingSurfaces(bookingId);
    return successActionResult('Booking moved back to pending.');
  } catch (error) {
    return actionResultFromError(
      error,
      'Unable to undo booking confirmation.',
      'undo_confirmation_failed'
    );
  }
}

export async function undoConfirmationFormAction(formData: FormData): Promise<void> {
  await undoConfirmationActionResult(formData);
}

export async function cancelBookingActionResult(formData: FormData): Promise<ServerActionResult> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');
  const reason = String(formData.get('reason') ?? 'Cancelled by super-admin');

  if (!bookingId) {
    return errorActionResult('Booking id is required.', 'missing_booking_id');
  }

  try {
    await fetchAdminGateway(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'CANCELLED', reason }),
    });
    revalidateBookingSurfaces(bookingId);
    return successActionResult('Booking cancelled.');
  } catch (error) {
    return actionResultFromError(error, 'Unable to cancel this booking.', 'cancel_failed');
  }
}

export async function cancelBookingFormAction(formData: FormData): Promise<void> {
  await cancelBookingActionResult(formData);
}

export async function resendConfirmationActionResult(
  formData: FormData
): Promise<ServerActionResult> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');

  if (!bookingId) {
    return errorActionResult('Booking id is required.', 'missing_booking_id');
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/resend-email`, {
      method: 'POST',
    });
    revalidateBookingSurfaces(bookingId);
    return successActionResult('Confirmation email resent.');
  } catch (error) {
    return actionResultFromError(
      error,
      'Unable to resend confirmation email.',
      'resend_confirmation_failed'
    );
  }
}

export async function resendConfirmationFormAction(formData: FormData): Promise<void> {
  await resendConfirmationActionResult(formData);
}

export async function flagBookingActionResult(formData: FormData): Promise<ServerActionResult> {
  await requireSuperAdminSurfaceAccess('bookings');
  const bookingId = String(formData.get('bookingId') ?? '');
  const flagged = formData.get('flagged') === 'true';

  if (!bookingId) {
    return errorActionResult('Booking id is required.', 'missing_booking_id');
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/flag`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flagged }),
    });
    revalidateBookingSurfaces(bookingId);
    return successActionResult(flagged ? 'Booking flagged for review.' : 'Booking flag removed.');
  } catch (error) {
    return actionResultFromError(error, 'Unable to update booking flag.', 'flag_update_failed');
  }
}

export async function flagBookingFormAction(formData: FormData): Promise<void> {
  await flagBookingActionResult(formData);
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
