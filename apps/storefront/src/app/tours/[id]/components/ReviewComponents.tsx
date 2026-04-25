'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import { Plus, Star, ThumbsUp, X } from 'lucide-react';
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
    <div className="mb-8">
      <h3 className="mb-4 text-lg font-black">Customer photos</h3>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {photos.slice(0, 9).map((url, i) => (
          <Image
            key={i}
            src={url}
            onClick={() => onOpen(photos, i)}
            width={112}
            height={112}
            className="h-24 w-24 shrink-0 cursor-pointer rounded-lg object-cover transition-transform hover:scale-105"
            alt={`Customer photo ${i + 1}`}
            loading="lazy"
            unoptimized
          />
        ))}
        {photos.length > 9 && (
          <div
            onClick={() => onOpen(photos, 9)}
            className="flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-slate-100 text-base font-bold text-slate-500"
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
  const featuredReview = reviews.find((review) => review?.content || review?.text);
  const featuredText = featuredReview?.content || featuredReview?.text || '';

  return (
    <div className="mb-8 grid gap-7 sm:grid-cols-[180px_minmax(0,1fr)]">
      <div>
        <div className="text-foreground text-4xl leading-none font-black">{avgRating}</div>
        <RenderStars rating={Number(avgRating)} className="flex gap-0.5 text-amber-400" size={16} />
        <p className="text-muted-foreground mt-2 text-sm">
          {t('based_on_reviews') && t('based_on_reviews') !== 'based_on_reviews'
            ? t('based_on_reviews').replace('{count}', String(count))
            : `Based on ${count} reviews`}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)]">
        <div className="flex min-w-[200px] flex-1 flex-col justify-center gap-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const pct =
              count > 0
                ? Math.round(
                    (reviews.filter((r) => Math.round(r.overallRating) === star).length / count) *
                      100
                  )
                : 0;
            return (
              <div key={star} className="flex items-center gap-3">
                <span className="w-3 text-right text-sm font-bold text-slate-500">{star}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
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
        <div className="rounded-xl bg-[var(--bg-section-alt)] p-4">
          <h3 className="text-foreground m-0 mb-2 text-sm font-black">What travelers are saying</h3>
          {featuredText ? (
            <p className="text-muted-foreground m-0 line-clamp-3 text-sm leading-relaxed">
              {featuredText}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {['Guide', 'Value', 'Service', 'Organization'].map((label) => (
              <span
                key={label}
                className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[var(--text-body)]"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==== REVIEW CARD ==== */
interface ReviewCardProps {
  review: any;
  index: number;
  onOpenImages: (images: string[], idx: number) => void;
}

function formatReviewSubLabel(rev: any): string {
  const country = rev.user?.country || rev.country || '';
  const date = rev.createdAt
    ? new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : rev.date || '';
  return [country, date].filter(Boolean).join(' • ');
}

export function ReviewCard({ review: rev, index, onOpenImages }: ReviewCardProps) {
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

  return (
    <article className="border-border border-t py-5">
      {/* Header: avatar + name/date + stars */}
      <div className="mb-3 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black"
            style={{ background: avatarBg, color: avatarColor }}
          >
            {initials}
          </div>
          <div>
            <div className="text-foreground text-sm font-bold">
              {rev.user?.name || rev.userName || 'Guest'}
            </div>
            {subLabel && <div className="text-muted-foreground mt-0.5 text-xs">{subLabel}</div>}
          </div>
        </div>
        <RenderStars
          rating={Number(rev.overallRating || 0)}
          className="flex gap-0.5 text-amber-400"
          size={14}
        />
      </div>

      {/* Review text — italic with outer quotes */}
      <p className="mb-4 max-w-[760px] text-sm leading-[1.7] text-slate-600">
        {rev.content || rev.text}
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
        <div className="bg-muted/40 mt-4 rounded-lg p-4">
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
    </article>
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
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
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
    <form onSubmit={submit} className="border-border mt-10 rounded-lg border bg-white p-5">
      <h4 className="text-foreground mb-4 text-lg font-bold">
        {uiText('write_review', 'Write a review')}
      </h4>
      <div className="mb-4">
        <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(120px,160px)_minmax(0,1fr)] sm:items-center">
          <span id="review-rating-label" className="text-foreground text-sm font-semibold">
            {uiText('overall_rating', 'Overall')}
          </span>
          <div
            role="radiogroup"
            aria-labelledby="review-rating-label"
            className="flex flex-wrap items-center gap-2"
            onMouseLeave={() => setHoveredRating(null)}
          >
            {[1, 2, 3, 4, 5].map((score) => {
              const activeRating = hoveredRating ?? form.rating;
              const selected = form.rating === score;

              return (
                <button
                  key={score}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`${score} ${score === 1 ? 'star' : 'stars'}`}
                  onMouseEnter={() => setHoveredRating(score)}
                  onClick={() => setForm((p) => ({ ...p, rating: score }))}
                  className="text-muted-foreground focus-visible:ring-marine/30 inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:text-amber-500 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <Star
                    size={28}
                    strokeWidth={2}
                    className={activeRating >= score ? 'text-amber-500' : 'text-slate-300'}
                    fill={activeRating >= score ? 'currentColor' : 'none'}
                  />
                </button>
              );
            })}
            <span className="text-muted-foreground ml-1 text-sm font-semibold">
              {form.rating}/5
            </span>
          </div>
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
        className="bg-marine hover:bg-marine/90 mt-4 w-full rounded-lg px-6 py-3 text-base font-bold !text-white shadow-md transition-colors disabled:opacity-50"
      >
        {submitting
          ? uiText('submitting', 'Submitting...')
          : uiText('submit_review', 'Submit review')}
      </button>
    </form>
  );
}
