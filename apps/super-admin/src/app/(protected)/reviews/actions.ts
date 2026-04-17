'use server';

import { revalidatePath } from 'next/cache';
import { fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import type { StudioMutationState } from '@/app/(protected)/catalog/actions';

export type { StudioMutationState };

const IDLE: StudioMutationState = { status: 'idle', message: '' };
export { IDLE };

function revalidateReviewSurfaces() {
  revalidatePath('/reviews');
  revalidatePath('/dashboard');
}

// ─── Approve ──────────────────────────────────────────────────────────────────

export async function approveReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('reviews');
  const reviewId = formData.get('reviewId') as string | null;
  if (!reviewId) return { status: 'error', message: 'Review ID is required.' };

  try {
    await fetchAdminGateway(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
    revalidateReviewSurfaces();
    return { status: 'success', message: 'Review approved.' };
  } catch {
    return { status: 'error', message: 'Failed to approve review.' };
  }
}

// ─── Reject ───────────────────────────────────────────────────────────────────

export async function rejectReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('reviews');
  const reviewId = formData.get('reviewId') as string | null;
  if (!reviewId) return { status: 'error', message: 'Review ID is required.' };

  try {
    await fetchAdminGateway(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'rejected' }),
    });
    revalidateReviewSurfaces();
    return { status: 'success', message: 'Review rejected.' };
  } catch {
    return { status: 'error', message: 'Failed to reject review.' };
  }
}

// ─── Hide ─────────────────────────────────────────────────────────────────────

export async function hideReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('reviews');
  const reviewId = formData.get('reviewId') as string | null;
  if (!reviewId) return { status: 'error', message: 'Review ID is required.' };

  try {
    await fetchAdminGateway(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'hidden' }),
    });
    revalidateReviewSurfaces();
    return { status: 'success', message: 'Review hidden.' };
  } catch {
    return { status: 'error', message: 'Failed to hide review.' };
  }
}

// ─── Feature / unfeature ──────────────────────────────────────────────────────

export async function toggleFeatureReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('reviews');
  const reviewId = formData.get('reviewId') as string | null;
  const featured = formData.get('isFeatured') === 'true';
  if (!reviewId) return { status: 'error', message: 'Review ID is required.' };

  try {
    await fetchAdminGateway(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFeatured: featured }),
    });
    revalidateReviewSurfaces();
    return { status: 'success', message: featured ? 'Review featured.' : 'Review unfeatured.' };
  } catch {
    return { status: 'error', message: 'Failed to update feature state.' };
  }
}

// ─── Admin reply ──────────────────────────────────────────────────────────────

export async function adminReplyAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('reviews');
  const reviewId = formData.get('reviewId') as string | null;
  const adminReply = (formData.get('adminReply') as string | null) ?? '';
  if (!reviewId) return { status: 'error', message: 'Review ID is required.' };

  try {
    await fetchAdminGateway(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminReply }),
    });
    revalidateReviewSurfaces();
    return { status: 'success', message: 'Reply saved.' };
  } catch {
    return { status: 'error', message: 'Failed to save reply.' };
  }
}
