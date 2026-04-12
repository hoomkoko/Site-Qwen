'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import { MessageSquare, Plus, ThumbsUp, X } from 'lucide-react';
import { RenderStars } from './pdpUtils';
import { reviewsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ==== CUSTOMER PHOTOS ==== */
export function CustomerPhotosSection({
  reviews,
  onOpen,
}: {
  reviews: any[];
  onOpen: (imgs: string[], idx: number) => void;
}) {
  const photos = reviews.flatMap((r) => r.photos?.map((p: any) => p.url) || []).slice(0, 10);
  if (!photos.length) return null;
  return (
    <div className="mb-16">
      <h3 className="mb-6 text-lg font-bold">Customer photos</h3>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {photos.slice(0, 9).map((url, i) => (
          <Image
            key={i}
            src={url}
            onClick={() => onOpen(photos, i)}
            width={112}
            height={112}
            className="h-28 w-28 shrink-0 cursor-pointer rounded-2xl object-cover transition-transform hover:scale-105"
            alt={`Customer photo ${i + 1}`}
            loading="lazy"
            unoptimized
          />
        ))}
        {photos.length > 9 && (
          <div
            onClick={() => onOpen(photos, 9)}
            className="flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-slate-100 text-base font-bold text-slate-500"
          >
            +{photos.length - 9} photos
          </div>
        )}
      </div>
    </div>
  );
}

/* ==== REVIEWS SUMMARY ==== */
interface ReviewsSummaryProps {
  avgRating: string | number;
  count: number;
  reviews: any[];
  t: (key: string) => string;
}

export function ReviewsSummary({ avgRating, count, reviews, t }: ReviewsSummaryProps) {
  return (
    <div className="mb-12 flex flex-wrap items-start gap-16">
      {/* Left: big number + stars + count */}
      <div className="min-w-[160px]">
        <div className="text-foreground text-7xl leading-none font-black">{avgRating}</div>
        <RenderStars rating={Number(avgRating)} className="flex gap-0.5 text-amber-400" size={16} />
        <p className="text-muted-foreground mt-2 text-sm">
          {t('based_on_reviews') && t('based_on_reviews') !== 'based_on_reviews'
            ? t('based_on_reviews').replace('{count}', String(count))
            : `Based on ${count} reviews`}
        </p>
      </div>

      {/* Right: star bars */}
      <div className="flex min-w-[200px] flex-1 flex-col gap-2">
        {[5, 4, 3, 2, 1].map((star) => {
          const pct =
            count > 0
              ? Math.round(
                  (reviews.filter((r) => Math.round(r.overallRating) === star).length / count) * 100
                )
              : 0;
          return (
            <div key={star} className="flex items-center gap-3">
              <span className="w-3 text-right text-sm font-bold text-slate-500">{star}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-amber-400 transition-[width] duration-500 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-8 text-xs text-slate-400">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==== REVIEW CARD ==== */
interface ReviewCardProps {
  review: any;
  index: number;
  isAdmin: boolean;
  onOpenImages: (images: string[], idx: number) => void;
  onReplyPosted: () => void;
  t: (key: string) => string;
}

function formatReviewSubLabel(rev: any): string {
  const country = rev.user?.country || rev.country || '';
  const date = rev.createdAt
    ? new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : rev.date || '';
  return [country, date].filter(Boolean).join(' • ');
}

export function ReviewCard({
  review: rev,
  index,
  isAdmin,
  onOpenImages,
  onReplyPosted,
  t,
}: ReviewCardProps) {
  const [inlineReplyOpen, setInlineReplyOpen] = useState(false);
  const [inlineReplyText, setInlineReplyText] = useState('');
  const [helpful, setHelpful] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return JSON.parse(localStorage.getItem(`review-helpful-${rev.id}`) || 'false');
    } catch {
      return false;
    }
  });
  const reviewImages = rev.images || rev.photos?.map((photo: { url: string }) => photo.url) || [];
  const initials = (rev.user?.name || rev.userName || 'Guest').slice(0, 2).toUpperCase();
  const subLabel = formatReviewSubLabel(rev);

  // Cycle through pastel bg hues for avatar background
  const bgPalette = ['#e0f2fe', '#dcfce7', '#fef9c3', '#ede9fe'];
  const textPalette = ['#0369a1', '#15803d', '#a16207', '#6d28d9'];
  const avatarBg = bgPalette[index % bgPalette.length];
  const avatarColor = textPalette[index % textPalette.length];

  const submitReply = async () => {
    if (!inlineReplyText.trim()) return;
    try {
      await reviewsApi.update(rev.id, { adminReply: inlineReplyText });
      setInlineReplyOpen(false);
      setInlineReplyText('');
      toast('Reply posted!', 'success');
      onReplyPosted();
    } catch {
      toast('Failed to post reply', 'error');
    }
  };

  return (
    <div className="mb-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
      {/* Header: avatar + name/date + stars */}
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black"
            style={{ background: avatarBg, color: avatarColor }}
          >
            {initials}
          </div>
          <div>
            <div className="text-foreground text-[0.9375rem] font-bold">
              {rev.user?.name || rev.userName || 'Guest'}
            </div>
            {subLabel && (
              <div className="mt-0.5 text-[0.6875rem] font-bold tracking-[0.06em] text-slate-400 uppercase">
                {subLabel}
              </div>
            )}
          </div>
        </div>
        <RenderStars
          rating={Number(rev.overallRating || 0)}
          className="flex gap-0.5 text-amber-400"
          size={14}
        />
      </div>

      {/* Review text — italic with outer quotes */}
      <p className="mb-4 text-[0.9375rem] leading-[1.75] text-slate-600 italic">
        &ldquo;{rev.content || rev.text}&rdquo;
      </p>

      {/* Review images */}
      {reviewImages.length > 0 && (
        <div className="mb-3 flex gap-2">
          {reviewImages.map((img: string, i: number) => (
            <div
              key={i}
              className="relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg"
              role="button"
              tabIndex={0}
              onClick={() => onOpenImages(reviewImages, i)}
              onKeyDown={(e) => e.key === 'Enter' && onOpenImages(reviewImages, i)}
            >
              <Image
                src={img}
                alt="Review attachment"
                fill
                style={{ objectFit: 'cover' }}
                loading="lazy"
                unoptimized
              />
            </div>
          ))}
        </div>
      )}

      {/* Helpful button */}
      <button
        type="button"
        onClick={() => {
          const next = !helpful;
          setHelpful(next);
          try {
            localStorage.setItem(`review-helpful-${rev.id}`, JSON.stringify(next));
          } catch {
            /* ignore */
          }
        }}
        className={`inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-[0.8125rem] font-semibold transition-colors duration-150 hover:text-[var(--color-primary)] ${helpful ? 'text-[var(--color-primary)]' : 'text-slate-400'}`}
      >
        <ThumbsUp size={16} />
        Helpful
      </button>

      {/* Admin reply */}
      {rev.adminReply && (
        <div className="bg-muted/40 mt-4 rounded-xl p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="bg-marine flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white">
              S
            </div>
            <div>
              <span className="text-foreground text-sm font-bold">
                {rev.adminName || 'SeaLand Trip'}
              </span>
              <span className="text-muted-foreground text-xs">
                {' '}
                &mdash; {rev.adminReplyDate} &bull; Manager
              </span>
            </div>
          </div>
          <p className="text-muted-foreground m-0 text-sm leading-relaxed">{rev.adminReply}</p>
        </div>
      )}

      {/* Inline Admin Reply Form */}
      {isAdmin && (
        <div style={{ marginTop: 'var(--space-3)' }}>
          {inlineReplyOpen ? (
            <div className="border-border flex flex-col gap-3 rounded-xl border bg-white p-4">
              <textarea
                className="border-border focus:ring-marine/30 w-full resize-none rounded-lg border p-3 text-sm outline-none focus:ring-2"
                value={inlineReplyText}
                onChange={(e) => setInlineReplyText(e.target.value)}
                placeholder="Write your official response..."
                rows={3}
              />
              <div className="flex justify-end gap-2">
                <button
                  className="text-muted-foreground hover:bg-muted rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
                  onClick={() => setInlineReplyOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="bg-marine hover:bg-marine/90 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors"
                  onClick={submitReply}
                >
                  Post Reply
                </button>
              </div>
            </div>
          ) : (
            <button
              className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors"
              onClick={() => {
                setInlineReplyOpen(true);
                setInlineReplyText(rev.adminReply || '');
              }}
            >
              <MessageSquare size={14} /> {rev.adminReply ? 'Edit Reply' : 'Reply to Review'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ==== REVIEW COMPOSER ==== */
interface ReviewComposerProps {
  tourId: string | number;
  user: any;
  onSubmitted: () => void | Promise<void>;
  t: (key: string) => string;
}

const RATING_CATEGORIES = [
  'QUALITY',
  'VALUE',
  'GUIDE',
  'MEETING_POINT',
  'ITINERARY',
  'DIFFICULTY',
] as const;

export function ReviewComposer({ tourId, onSubmitted, t }: ReviewComposerProps) {
  const [form, setForm] = useState<{ rating: number; text: string; previews: string[] }>({
    rating: 5,
    text: '',
    previews: [],
  });
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    if (files.length + selected.length > 3) {
      toast(uiText('max_3_images', 'Maximum 3 images allowed'), 'warning');
      return;
    }
    // Store raw files for FormData upload
    setFiles((prev) => [...prev, ...selected.slice(0, 3 - prev.length)]);
    // Generate previews (lightweight object URLs)
    selected.slice(0, 3 - files.length).forEach((file) => {
      const url = URL.createObjectURL(file);
      setForm((p) => ({ ...p, previews: [...p.previews, url] }));
    });
  };

  const removeImage = (idx: number) => {
    const removedPreview = form.previews[idx];
    if (removedPreview) URL.revokeObjectURL(removedPreview);
    setForm((p) => ({ ...p, previews: p.previews.filter((_, i) => i !== idx) }));
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      // Build ratings object — map single rating to all 6 categories
      const ratings = Object.fromEntries(
        RATING_CATEGORIES.map((cat) => [cat, form.rating])
      ) as Record<(typeof RATING_CATEGORIES)[number], number>;

      // Generate title from text
      const title =
        form.text.length > 80
          ? form.text.slice(0, 77).trimEnd() + '...'
          : form.text.slice(0, 80) || 'Review';

      // Step 1: Create the review
      const review = await reviewsApi.create({
        tourId: String(tourId),
        title,
        content: form.text,
        ratings,
      });

      // Step 2: Upload photos if any
      if (files.length > 0 && review?.id) {
        try {
          await reviewsApi.uploadPhotos(review.id, files);
        } catch {
          toast(uiText('photo_upload_error', 'Review saved but photo upload failed.'), 'warning');
        }
      }

      // Cleanup preview URLs
      form.previews.forEach((url) => URL.revokeObjectURL(url));

      await onSubmitted();
      setForm({ rating: 5, text: '', previews: [] });
      setFiles([]);
      toast(uiText('review_submitted', 'Review submitted!'), 'success');
    } catch {
      toast(uiText('review_error', 'Error submitting review.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="border-border mt-10 rounded-2xl border bg-white p-6">
      <h4 className="text-foreground mb-4 text-lg font-bold">
        {uiText('write_review', 'Write a review')}
      </h4>
      <div className="mb-4">
        <div className="flex items-center gap-3">
          <label htmlFor="review-rating" className="text-foreground text-sm font-semibold">
            {uiText('overall_rating', 'Overall')}
          </label>
          <select
            id="review-rating"
            value={form.rating}
            onChange={(e) => setForm((p) => ({ ...p, rating: Number(e.target.value) }))}
            className="border-border focus:ring-marine/30 rounded-lg border px-3 py-2 text-sm font-semibold outline-none focus:ring-2"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} stars
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mb-4">
        <label className="text-foreground mb-2 block text-sm font-semibold">
          {uiText('add_photos', 'Add photos')}{' '}
          <span className="text-muted-foreground text-xs font-normal">(Max 3)</span>
        </label>
        {form.previews.length > 0 && (
          <div className="mb-3 flex gap-2">
            {form.previews.map((img, idx) => (
              <div key={idx} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                <Image src={img} alt="" fill style={{ objectFit: 'cover' }} unoptimized />
                <button
                  type="button"
                  className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow"
                  onClick={() => removeImage(idx)}
                >
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
        {form.previews.length < 3 && (
          <>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              id="review-image-upload"
              className="hidden"
            />
            <label
              htmlFor="review-image-upload"
              className="border-border text-muted-foreground hover:border-marine hover:text-marine inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed px-4 py-2 text-sm font-semibold transition-colors"
            >
              <Plus size={16} /> {uiText('upload_photo', 'Upload photo')}
            </label>
          </>
        )}
      </div>
      <textarea
        className="border-border focus:ring-marine/30 mb-4 w-full resize-none rounded-lg border p-3 text-sm outline-none focus:ring-2"
        value={form.text}
        onChange={(e) => setForm((p) => ({ ...p, text: e.target.value }))}
        placeholder={uiText('review_placeholder', 'Share your experience...')}
        rows={4}
        required
        minLength={10}
      />
      <button
        type="submit"
        disabled={submitting}
        className="bg-marine hover:bg-marine/90 mt-4 w-full rounded-xl px-6 py-3 text-base font-bold text-white shadow-md transition-colors disabled:opacity-50"
      >
        {submitting
          ? uiText('submitting', 'Submitting...')
          : uiText('submit_review', 'Submit review')}
      </button>
    </form>
  );
}
