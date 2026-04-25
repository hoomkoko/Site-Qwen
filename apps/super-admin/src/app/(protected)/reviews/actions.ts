'use server';

import { revalidatePath } from 'next/cache';
import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import type { StudioMutationState } from '@/app/(protected)/tours/actions';

export type { StudioMutationState };

const IDLE: StudioMutationState = { status: 'idle', message: '' };
export { IDLE };

function revalidateReviewSurfaces() {
  for (const path of ['/reviews', '/dashboard']) {
    try {
      revalidatePath(path, 'page');
    } catch (error) {
      console.error(`Failed to revalidate ${path} after review mutation`, error);
    }
  }
}

function isNextControlFlowError(error: unknown) {
  if (!error || typeof error !== 'object' || !('digest' in error)) {
    return false;
  }

  const digest = String((error as { digest?: unknown }).digest ?? '');
  return digest.startsWith('NEXT_REDIRECT') || digest.startsWith('NEXT_NOT_FOUND');
}

function mutationErrorMessage(error: unknown, fallback: string) {
  if (error instanceof AdminGatewayError && error.message) {
    return error.message;
  }

  return fallback;
}

async function updateReview(
  formData: FormData,
  payload: Record<string, unknown>,
  successMessage: string,
  fallbackErrorMessage: string
): Promise<StudioMutationState> {
  const reviewId = formData.get('reviewId') as string | null;
  if (!reviewId) return { status: 'error', message: 'Review ID is required.' };

  try {
    await requireSuperAdminSurfaceAccess('reviews');
    await fetchAdminGateway(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    revalidateReviewSurfaces();
    return { status: 'success', message: successMessage };
  } catch (error) {
    if (isNextControlFlowError(error)) {
      throw error;
    }

    return { status: 'error', message: mutationErrorMessage(error, fallbackErrorMessage) };
  }
}

// ─── Approve ──────────────────────────────────────────────────────────────────

export async function approveReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  return updateReview(
    formData,
    { status: 'approved' },
    'Review approved.',
    'Failed to approve review.'
  );
}

// ─── Reject ───────────────────────────────────────────────────────────────────

export async function rejectReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  return updateReview(
    formData,
    { status: 'rejected' },
    'Review rejected.',
    'Failed to reject review.'
  );
}

// ─── Hide ─────────────────────────────────────────────────────────────────────

export async function hideReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  return updateReview(formData, { status: 'hidden' }, 'Review hidden.', 'Failed to hide review.');
}

// ─── Feature / unfeature ──────────────────────────────────────────────────────

export async function toggleFeatureReviewAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  const featured = formData.get('isFeatured') === 'true';
  return updateReview(
    formData,
    { isFeatured: featured },
    featured ? 'Review featured.' : 'Review unfeatured.',
    'Failed to update feature state.'
  );
}

// ─── Admin reply ──────────────────────────────────────────────────────────────

export async function adminReplyAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  const adminReply = (formData.get('adminReply') as string | null) ?? '';
  return updateReview(formData, { adminReply }, 'Reply saved.', 'Failed to save reply.');
}
