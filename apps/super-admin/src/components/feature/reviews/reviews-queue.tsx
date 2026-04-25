'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import type { ReviewRecord } from '@/lib/super-admin-control-data';
import {
  approveReviewAction,
  rejectReviewAction,
  hideReviewAction,
  toggleFeatureReviewAction,
  adminReplyAction,
  IDLE,
} from '@/app/(protected)/reviews/actions';
import { useToast } from '@/components/ui/toast';
import { FormSubmitButton } from '@/components/forms/form-submit-button';

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  return <span className={`rv-status rv-status--${status}`}>{status}</span>;
}

function getReviewIdentifier(content: string, wordLimit = 9) {
  const words = content.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'No review content';

  const snippet = words.slice(0, wordLimit).join(' ');
  return words.length > wordLimit ? `${snippet}...` : snippet;
}

// ─── Star rating ──────────────────────────────────────────────────────────────

function StarRating({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span className="rv-stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= full ? 'rv-star rv-star--filled' : 'rv-star'}>
          ★
        </span>
      ))}
      <span className="rv-stars-label">{value.toFixed(1)}</span>
    </span>
  );
}

// ─── Row quick actions ────────────────────────────────────────────────────────

function RowActions({
  review,
  onOpen,
}: {
  review: ReviewRecord;
  onOpen: (review: ReviewRecord) => void;
}) {
  const [approveState, dispatchApprove] = useActionState(approveReviewAction, IDLE);
  const [rejectState, dispatchReject] = useActionState(rejectReviewAction, IDLE);

  return (
    <div className="rv-row-actions">
      <button type="button" className="rv-action-btn" onClick={() => onOpen(review)}>
        Review
      </button>
      {review.status !== 'approved' && (
        <form action={dispatchApprove}>
          <input type="hidden" name="reviewId" value={review.id} />
          <FormSubmitButton className="rv-action-btn rv-action-btn--approve" pendingLabel="…">
            Approve
          </FormSubmitButton>
        </form>
      )}
      {review.status !== 'rejected' && (
        <form action={dispatchReject}>
          <input type="hidden" name="reviewId" value={review.id} />
          <FormSubmitButton className="rv-action-btn rv-action-btn--reject" pendingLabel="…">
            Reject
          </FormSubmitButton>
        </form>
      )}
      {(approveState.status === 'error' || rejectState.status === 'error') && (
        <span className="rv-inline-error">
          {approveState.status === 'error' ? approveState.message : rejectState.message}
        </span>
      )}
    </div>
  );
}

// ─── Detail drawer ────────────────────────────────────────────────────────────

function ReviewDetailDrawer({ review, onClose }: { review: ReviewRecord; onClose: () => void }) {
  const [approveState, dispatchApprove] = useActionState(approveReviewAction, IDLE);
  const [rejectState, dispatchReject] = useActionState(rejectReviewAction, IDLE);
  const [hideState, dispatchHide] = useActionState(hideReviewAction, IDLE);
  const [featureState, dispatchFeature] = useActionState(toggleFeatureReviewAction, IDLE);
  const [replyState, dispatchReply] = useActionState(adminReplyAction, IDLE);
  const toast = useToast();
  const approveFormRef = useRef<HTMLFormElement>(null);
  const rejectFormRef = useRef<HTMLFormElement>(null);
  const hideFormRef = useRef<HTMLFormElement>(null);

  const anyFeedback = [approveState, rejectState, hideState, featureState, replyState].find(
    (s) => s.status !== 'idle'
  );

  useEffect(() => {
    const feedbackStates = [approveState, rejectState, hideState, featureState, replyState];
    for (const state of feedbackStates) {
      if (state.status === 'success' && state.message) {
        toast.success(state.message);
      } else if (state.status === 'error' && state.message) {
        toast.error(state.message);
      }
    }
  }, [approveState, featureState, hideState, rejectState, replyState, toast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key.toLowerCase() === 'a' && review.status !== 'approved') {
        event.preventDefault();
        approveFormRef.current?.requestSubmit();
      }

      if (event.key.toLowerCase() === 'r' && review.status !== 'rejected') {
        event.preventDefault();
        rejectFormRef.current?.requestSubmit();
      }

      if (event.key.toLowerCase() === 'h' && review.status !== 'hidden') {
        event.preventDefault();
        hideFormRef.current?.requestSubmit();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [review.status]);

  const categoryLabels: Record<string, string> = {
    QUALITY: 'Quality',
    VALUE: 'Value',
    GUIDE: 'Guide',
    MEETING_POINT: 'Meeting point',
    ITINERARY: 'Itinerary',
    DIFFICULTY: 'Difficulty',
  };
  const reviewIdentifier = getReviewIdentifier(review.content, 12);

  return (
    <aside className="rv-drawer">
      <div className="rv-drawer-header">
        <div className="rv-drawer-title-row">
          <span className="rv-drawer-eyebrow">Review detail</span>
          <button type="button" className="rv-drawer-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <h2 className="rv-drawer-title">{reviewIdentifier}</h2>
        <div className="rv-drawer-meta">
          <StatusBadge status={review.status} />
          <StarRating value={review.overallRating} />
          {review.verified && <span className="rv-verified-badge">Verified booking</span>}
          {review.isFeatured && <span className="rv-featured-badge">Featured</span>}
          <span className="rv-drawer-age">{review.ageLabel}</span>
        </div>
      </div>

      <div className="rv-drawer-body">
        {/* Tour + user context */}
        <div className="rv-drawer-context">
          <div className="rv-context-row">
            <span className="rv-context-label">Tour</span>
            <span className="rv-context-value">{review.tour.title}</span>
          </div>
          <div className="rv-context-row">
            <span className="rv-context-label">Author</span>
            <span className="rv-context-value">{review.user.name}</span>
          </div>
          <div className="rv-context-row">
            <span className="rv-context-label">Source</span>
            <span className="rv-context-value">{review.sourceLabel}</span>
          </div>
        </div>

        {/* Review content */}
        <div className="rv-drawer-section">
          <p className="rv-review-content">{review.content}</p>
        </div>

        {/* Category ratings */}
        {Object.keys(review.categoryRatings).length > 0 && (
          <div className="rv-drawer-section">
            <h3 className="rv-drawer-section-title">Category ratings</h3>
            <div className="rv-category-ratings">
              {Object.entries(review.categoryRatings).map(([cat, score]) => (
                <div key={cat} className="rv-category-rating-row">
                  <span className="rv-category-label">{categoryLabels[cat] ?? cat}</span>
                  <div className="rv-category-bar-wrap">
                    <div
                      className="rv-category-bar"
                      style={{ width: `${(score / 5) * 100}%` }}
                      data-score={score}
                    />
                  </div>
                  <span className="rv-category-score">{score}/5</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Media */}
        {review.images.length > 0 && (
          <div className="rv-drawer-section">
            <h3 className="rv-drawer-section-title">Photos ({review.images.length})</h3>
            <div className="rv-photo-grid">
              {review.images.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={url}
                  alt={`Review photo ${i + 1}`}
                  className="rv-photo"
                  loading="lazy"
                />
              ))}
            </div>
          </div>
        )}

        {/* Admin reply */}
        <div className="rv-drawer-section">
          <h3 className="rv-drawer-section-title">Admin reply</h3>
          <form action={dispatchReply} className="rv-reply-form">
            <input type="hidden" name="reviewId" value={review.id} />
            <textarea
              name="adminReply"
              className="rv-reply-textarea"
              defaultValue={review.adminReply ?? ''}
              placeholder="Write a reply visible to the customer…"
              rows={4}
            />
            <div className="rv-reply-footer">
              <FormSubmitButton className="rv-action-btn" pendingLabel="Saving…">
                Save reply
              </FormSubmitButton>
              {review.adminReply && (
                <span className="rv-reply-meta">Last reply by {review.adminName ?? 'Admin'}</span>
              )}
            </div>
          </form>
          {replyState.status !== 'idle' && (
            <span className={replyState.status === 'error' ? 'rv-inline-error' : 'rv-inline-ok'}>
              {replyState.message}
            </span>
          )}
        </div>

        {/* Moderation actions */}
        <div className="rv-drawer-section rv-drawer-actions">
          {review.status !== 'approved' && (
            <form ref={approveFormRef} action={dispatchApprove}>
              <input type="hidden" name="reviewId" value={review.id} />
              <FormSubmitButton
                className="rv-action-btn rv-action-btn--approve"
                pendingLabel="Approving…"
              >
                Approve
              </FormSubmitButton>
            </form>
          )}
          {review.status !== 'rejected' && (
            <form ref={rejectFormRef} action={dispatchReject}>
              <input type="hidden" name="reviewId" value={review.id} />
              <FormSubmitButton
                className="rv-action-btn rv-action-btn--reject"
                pendingLabel="Rejecting…"
              >
                Reject
              </FormSubmitButton>
            </form>
          )}
          {review.status !== 'hidden' && (
            <form ref={hideFormRef} action={dispatchHide}>
              <input type="hidden" name="reviewId" value={review.id} />
              <FormSubmitButton className="rv-action-btn" pendingLabel="Hiding…">
                Hide
              </FormSubmitButton>
            </form>
          )}
          <form action={dispatchFeature}>
            <input type="hidden" name="reviewId" value={review.id} />
            <input type="hidden" name="isFeatured" value={review.isFeatured ? 'false' : 'true'} />
            <FormSubmitButton className="rv-action-btn" pendingLabel="…">
              {review.isFeatured ? 'Unfeature' : 'Feature'}
            </FormSubmitButton>
          </form>
        </div>

        {anyFeedback && anyFeedback.status !== 'idle' && (
          <div
            className={`rv-feedback ${anyFeedback.status === 'error' ? 'rv-feedback--err' : 'rv-feedback--ok'}`}
          >
            {anyFeedback.message}
          </div>
        )}
      </div>
      <div className="rv-drawer-shortcuts" aria-label="Review shortcuts">
        <button
          type="button"
          className="rv-shortcut-chip"
          onClick={() => approveFormRef.current?.requestSubmit()}
          disabled={review.status === 'approved'}
        >
          A Approve
        </button>
        <button
          type="button"
          className="rv-shortcut-chip"
          onClick={() => rejectFormRef.current?.requestSubmit()}
          disabled={review.status === 'rejected'}
        >
          R Reject
        </button>
        <button
          type="button"
          className="rv-shortcut-chip"
          onClick={() => hideFormRef.current?.requestSubmit()}
          disabled={review.status === 'hidden'}
        >
          H Hide
        </button>
      </div>
    </aside>
  );
}

// ─── Reviews queue table ──────────────────────────────────────────────────────

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Hidden', value: 'hidden' },
];

interface ReviewsQueueProps {
  reviews: ReviewRecord[];
  totalPending: number;
  initialStatusFilter?: string;
  initialQuery?: string;
  activeViewLabel?: string;
}

export function ReviewsQueue({
  reviews,
  totalPending,
  initialStatusFilter = 'pending',
  initialQuery = '',
  activeViewLabel = 'Custom',
}: ReviewsQueueProps) {
  const [activeReview, setActiveReview] = useState<ReviewRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [q, setQ] = useState(initialQuery);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const visible = useMemo(
    () =>
      reviews.filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (q) {
          const lq = q.toLowerCase();
          return (
            r.content.toLowerCase().includes(lq) ||
            r.user.name.toLowerCase().includes(lq) ||
            r.tour.title.toLowerCase().includes(lq)
          );
        }
        return true;
      }),
    [q, reviews, statusFilter]
  );

  const resolvedActiveReview =
    (activeReview ? visible.find((review) => review.id === activeReview.id) : null) ??
    activeReview ??
    null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

      const currentIndex = resolvedActiveReview
        ? visible.findIndex((review) => review.id === resolvedActiveReview.id)
        : -1;

      if (event.key === '?') {
        event.preventDefault();
        setShowShortcuts((value) => !value);
        return;
      }

      if (event.key.toLowerCase() === 'j') {
        event.preventDefault();
        if (!visible.length) return;
        const nextIndex = currentIndex < visible.length - 1 ? currentIndex + 1 : 0;
        setActiveReview(visible[Math.max(0, nextIndex)]);
        return;
      }

      if (event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!visible.length) return;
        const previousIndex = currentIndex <= 0 ? visible.length - 1 : currentIndex - 1;
        setActiveReview(visible[Math.max(0, previousIndex)]);
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resolvedActiveReview, visible]);

  return (
    <div
      className={`rv-workspace-inner ${resolvedActiveReview ? 'rv-workspace-inner--split' : ''}`}
    >
      <div className="rv-queue">
        {/* Toolbar */}
        <div className="rv-queue-toolbar">
          <div className="rv-status-tabs">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`rv-status-tab ${statusFilter === f.value ? 'rv-status-tab--active' : ''}`}
                onClick={() => setStatusFilter(f.value)}
              >
                {f.label}
                {f.value === 'pending' && totalPending > 0 && (
                  <span className="rv-pending-count">{totalPending}</span>
                )}
              </button>
            ))}
          </div>
          <span className="cp-governance-meta">Saved view: {activeViewLabel}</span>
          <button
            type="button"
            className="rv-shortcuts-button"
            onClick={() => setShowShortcuts((value) => !value)}
            aria-expanded={showShortcuts}
          >
            ? Shortcuts
          </button>
          <input
            type="search"
            className="rv-search"
            placeholder="Search reviews…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <span className="rv-count">
            {visible.length} review{visible.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Table */}
        {visible.length === 0 ? (
          <div className="rv-empty">
            {statusFilter === 'pending'
              ? 'No pending reviews. Queue is clear.'
              : 'No reviews match the current filter.'}
          </div>
        ) : (
          <table className="rv-table">
            <caption className="sr-only">
              Reviews moderation queue with rating, status, age, and moderation actions
            </caption>
            <thead>
              <tr>
                <th scope="col" className="rv-col-tour">
                  Tour
                </th>
                <th scope="col" className="rv-col-author">
                  Author
                </th>
                <th scope="col" className="rv-col-rating">
                  Rating
                </th>
                <th scope="col" className="rv-col-status">
                  Status
                </th>
                <th scope="col" className="rv-col-media">
                  Media
                </th>
                <th scope="col" className="rv-col-age">
                  Age
                </th>
                <th scope="col" className="rv-col-actions">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((review) => (
                <tr
                  key={review.id}
                  className={`rv-row ${resolvedActiveReview?.id === review.id ? 'rv-row--active' : ''} ${review.status === 'pending' ? 'rv-row--pending' : ''}`}
                  onClick={() => setActiveReview(review)}
                >
                  <td className="rv-col-tour">
                    <span className="rv-tour-title">{review.tour.title}</span>
                    <span className="rv-review-title">{getReviewIdentifier(review.content)}</span>
                  </td>
                  <td className="rv-col-author">
                    <span className="rv-author-name">{review.user.name}</span>
                    {review.verified && (
                      <span className="rv-verified-dot" title="Verified booking" />
                    )}
                  </td>
                  <td className="rv-col-rating">
                    <StarRating value={review.overallRating} />
                  </td>
                  <td className="rv-col-status">
                    <StatusBadge status={review.status} />
                  </td>
                  <td className="rv-col-media">
                    {review.photoCount > 0 ? (
                      <span className="rv-photo-count">
                        {review.photoCount} photo{review.photoCount !== 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="rv-no-media">—</span>
                    )}
                  </td>
                  <td className="rv-col-age">{review.ageLabel}</td>
                  <td className="rv-col-actions" onClick={(e) => e.stopPropagation()}>
                    <RowActions review={review} onOpen={setActiveReview} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showShortcuts && (
        <aside
          className="rv-shortcuts-panel"
          role="dialog"
          aria-modal="false"
          aria-label="Review moderation shortcuts"
        >
          <div className="rv-shortcuts-panel-header">
            <h3>Review queue shortcuts</h3>
            <button
              type="button"
              className="rv-drawer-close"
              onClick={() => setShowShortcuts(false)}
            >
              ✕
            </button>
          </div>
          <div className="rv-shortcuts-grid">
            <div className="rv-shortcut-row">
              <kbd>J</kbd>
              <span>Next review</span>
            </div>
            <div className="rv-shortcut-row">
              <kbd>K</kbd>
              <span>Previous review</span>
            </div>
            <div className="rv-shortcut-row">
              <kbd>A</kbd>
              <span>Approve the open review</span>
            </div>
            <div className="rv-shortcut-row">
              <kbd>R</kbd>
              <span>Reject the open review</span>
            </div>
            <div className="rv-shortcut-row">
              <kbd>H</kbd>
              <span>Hide the open review</span>
            </div>
            <div className="rv-shortcut-row">
              <kbd>?</kbd>
              <span>Toggle this shortcut panel</span>
            </div>
          </div>
        </aside>
      )}

      {resolvedActiveReview && (
        <ReviewDetailDrawer review={resolvedActiveReview} onClose={() => setActiveReview(null)} />
      )}
    </div>
  );
}
