'use server';

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import type { StudioMutationState } from '@/app/(protected)/catalog/actions';

const idleStudioMutationState: StudioMutationState = { status: 'idle', message: '' };

function revalidateBookingSurfaces(bookingId?: string) {
  revalidatePath('/dashboard');
  revalidatePath('/bookings');
  if (bookingId) {
    revalidatePath(`/bookings/${bookingId}`);
  }
}

// ─── Confirm booking ──────────────────────────────────────────────────────────

export async function confirmBookingAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSession();
  const bookingId = formData.get('bookingId') as string;

  if (!bookingId) {
    return { status: 'error', message: 'Booking ID is required.' };
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/confirm`, { method: 'POST' });
    revalidateBookingSurfaces(bookingId);
    return { status: 'success', message: 'Booking confirmed successfully.' };
  } catch {
    return { status: 'error', message: 'Failed to confirm booking. Please try again.' };
  }
}

// ─── Cancel booking ───────────────────────────────────────────────────────────

export async function cancelBookingAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSession();
  const bookingId = formData.get('bookingId') as string;
  const reason = formData.get('reason') as string;

  if (!bookingId) {
    return { status: 'error', message: 'Booking ID is required.' };
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason ?? 'Cancelled by super-admin' }),
    });
    revalidateBookingSurfaces(bookingId);
    return { status: 'success', message: 'Booking cancelled.' };
  } catch {
    return { status: 'error', message: 'Failed to cancel booking. Please try again.' };
  }
}

// ─── Resend confirmation email ────────────────────────────────────────────────

export async function resendConfirmationAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSession();
  const bookingId = formData.get('bookingId') as string;

  if (!bookingId) {
    return { status: 'error', message: 'Booking ID is required.' };
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/resend-confirmation`, {
      method: 'POST',
    });
    revalidateBookingSurfaces(bookingId);
    return { status: 'success', message: 'Confirmation email resent.' };
  } catch {
    return { status: 'error', message: 'Failed to resend email. Please try again.' };
  }
}

// ─── Flag booking ─────────────────────────────────────────────────────────────

export async function flagBookingAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSession();
  const bookingId = formData.get('bookingId') as string;
  const flagged = formData.get('flagged') === 'true';

  if (!bookingId) {
    return { status: 'error', message: 'Booking ID is required.' };
  }

  try {
    await fetchAdminGateway(`/api/admin/bookings/${bookingId}/flag`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flagged }),
    });
    revalidateBookingSurfaces(bookingId);
    return {
      status: 'success',
      message: flagged ? 'Booking flagged for review.' : 'Flag removed.',
    };
  } catch {
    return { status: 'error', message: 'Failed to update flag. Please try again.' };
  }
}

// ─── Batch confirm ────────────────────────────────────────────────────────────

export async function batchConfirmBookingsAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSession();
  const ids = formData.getAll('bookingId') as string[];

  if (!ids.length) {
    return { status: 'error', message: 'No bookings selected.' };
  }

  try {
    await Promise.all(
      ids.map((id) => fetchAdminGateway(`/api/admin/bookings/${id}/confirm`, { method: 'POST' }))
    );
    revalidateBookingSurfaces();
    return { status: 'success', message: `${ids.length} booking(s) confirmed.` };
  } catch {
    return { status: 'error', message: 'One or more confirmations failed. Please try again.' };
  }
}

export async function batchFlagBookingsAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSession();
  const ids = formData.getAll('bookingId') as string[];
  const flagged = formData.get('flagged') !== 'false';

  if (!ids.length) {
    return { status: 'error', message: 'No bookings selected.' };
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
    return {
      status: 'success',
      message: flagged
        ? `${ids.length} booking(s) flagged for review.`
        : `${ids.length} booking flag(s) cleared.`,
    };
  } catch {
    return { status: 'error', message: 'One or more flag updates failed. Please try again.' };
  }
}

export async function confirmBookingFormAction(formData: FormData): Promise<void> {
  await confirmBookingAction(idleStudioMutationState, formData);
}

export async function cancelBookingFormAction(formData: FormData): Promise<void> {
  await cancelBookingAction(idleStudioMutationState, formData);
}

export async function resendConfirmationFormAction(formData: FormData): Promise<void> {
  await resendConfirmationAction(idleStudioMutationState, formData);
}

export async function flagBookingFormAction(formData: FormData): Promise<void> {
  await flagBookingAction(idleStudioMutationState, formData);
}

export async function batchConfirmBookingsFormAction(formData: FormData): Promise<void> {
  await batchConfirmBookingsAction(idleStudioMutationState, formData);
}

export async function batchFlagBookingsFormAction(formData: FormData): Promise<void> {
  await batchFlagBookingsAction(idleStudioMutationState, formData);
}
