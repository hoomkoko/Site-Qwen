'use client';
import React, { useState } from 'react';
import { MessageSquare, Check, Plus, X } from 'lucide-react';
import { RenderStars } from './pdpUtils';
import { reviewsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ==== REVIEWS SUMMARY ==== */
interface RatingDimension {
  label: string;
  value: number;
}

interface ReviewsSummaryProps {
  avgRating: string | number;
  count: number;
  dimensions?: RatingDimension[];
  t: (key: string) => string;
}

export function ReviewsSummary({ avgRating, count, dimensions, t }: ReviewsSummaryProps) {
  return (
    <div className="pdp-reviews__summary">
      <div className="pdp-reviews__score">
        <div className="pdp-reviews__big-num">{avgRating}</div>
        <RenderStars rating={Number(avgRating)} className="pdp-reviews__stars" size={14} />
      </div>
      <p className="pdp-reviews__count">
        {t('based_on_reviews') && t('based_on_reviews') !== 'based_on_reviews'
          ? t('based_on_reviews').replace('{count}', String(count))
          : `Based on ${count} reviews`}
      </p>
      {dimensions && dimensions.length > 0 && (
        <div className="pdp-reviews__dimensions">
          {dimensions.map((dim) => (
            <div key={dim.label} className="pdp-reviews__dimension">
              <span className="pdp-reviews__dimension-label">{dim.label}</span>
              <div className="pdp-reviews__dimension-bar">
                <div className="pdp-reviews__dimension-fill" style={{ width: `${(dim.value / 5) * 100}%` }} />
              </div>
              <span className="pdp-reviews__dimension-value">{dim.value.toFixed(1)}</span>
            </div>
          ))}
        </div>
      )}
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

export function ReviewCard({ review: rev, index, isAdmin, onOpenImages, onReplyPosted, t }: ReviewCardProps) {
  const [inlineReplyOpen,   setInlineReplyOpen]   = useState(false);
  const [inlineReplyText,   setInlineReplyText]   = useState('');
  const reviewImages = rev.images || rev.photos?.map((photo: { url: string }) => photo.url) || [];

  const colors = ['#9b59b6', '#3498db', '#e67e22', '#27ae60'];
  const bgCol  = colors[index % colors.length];

  const submitReply = async () => {
    if (!inlineReplyText.trim()) return;
    try {
      await reviewsApi.update(rev.id, { adminReply: inlineReplyText });
      setInlineReplyOpen(false);
      setInlineReplyText('');
      toast('Reply posted!', 'success');
      onReplyPosted();
    } catch { toast('Failed to post reply', 'error'); }
  };

  return (
    <div className="pdp-reviews__card">
      <div className="pdp-reviews__card-header">
        <div className="pdp-reviews__avatar" style={{ background: bgCol }}>
          {(rev.user?.name || rev.userName)?.charAt(0) || 'U'}
        </div>
        <div>
          <div className="pdp-reviews__card-name">{rev.user?.name || rev.userName || 'Guest'}</div>
          <div className="pdp-reviews__card-date">
            {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : rev.date}
            {rev.verified ? (
              <>
                {' '}&mdash; {t('verified_booking') !== 'verified_booking' ? t('verified_booking') : 'Verified booking'}
              </>
            ) : null}
          </div>
        </div>
      </div>

      <RenderStars rating={Number(rev.overallRating || 0)} className="pdp-reviews__card-rating" size={14} />
      <p className="pdp-reviews__card-text">{rev.content || rev.text}</p>

      {reviewImages.length > 0 && (
        <div className="pdp-reviews__card-images">
          {reviewImages.map((img: string, i: number) => (
            <div key={i} className="pdp-reviews__card-img" role="button" tabIndex={0}
              onClick={() => onOpenImages(reviewImages, i)}
              onKeyDown={(e) => e.key === 'Enter' && onOpenImages(reviewImages, i)}>
              <img src={img} alt="Review attachment" loading="lazy" />
            </div>
          ))}
        </div>
      )}

      {rev.adminReply && (
        <div className="pdp-reviews__reply">
          <div className="pdp-reviews__reply-header">
            <div className="pdp-reviews__reply-avatar">S</div>
            <div>
              <span className="pdp-reviews__reply-name">{rev.adminName || 'SeaLand Trip'}</span>
              <span className="pdp-reviews__reply-role"> &mdash; {rev.adminReplyDate} &bull; Manager</span>
            </div>
          </div>
          <p className="pdp-reviews__reply-text">{rev.adminReply}</p>
        </div>
      )}

      {isAdmin && (
        <div style={{ marginTop: 'var(--space-3)' }}>
          {inlineReplyOpen ? (
            <div className="pdp-reviews__admin-reply-form">
              <textarea
                value={inlineReplyText}
                onChange={e => setInlineReplyText(e.target.value)}
                placeholder="Write your official response..."
                rows={3}
              />
              <div className="pdp-reviews__admin-reply-actions">
                <button className="sl-btn sl-btn--sm sl-btn--ghost" onClick={() => setInlineReplyOpen(false)}>Cancel</button>
                <button className="sl-btn sl-btn--sm sl-btn--primary" onClick={submitReply}>Post Reply</button>
              </div>
            </div>
          ) : (
            <button className="pdp-headline__action-btn"
              onClick={() => { setInlineReplyOpen(true); setInlineReplyText(rev.adminReply || ''); }}>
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

export function ReviewComposer({ tourId, onSubmitted, t }: ReviewComposerProps) {
  const [form, setForm] = useState<{ rating: number; text: string; images: string[] }>({ rating: 5, text: '', images: [] });
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (form.images.length + files.length > 3) {
      toast(uiText('max_3_images', 'Maximum 3 images allowed'), 'warning');
      return;
    }
    let processed = 0;
    const newImages: string[] = [];
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        if (!ev.target?.result) return;
        const img = new (globalThis as any).Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          const MAX = 800;
          if (width > height && width > MAX) { height *= MAX / width; width = MAX; }
          else if (height > MAX) { width *= MAX / height; height = MAX; }
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
          newImages.push(canvas.toDataURL('image/jpeg', 0.6));
          processed++;
          if (processed === files.length) setForm(p => ({ ...p, images: [...p.images, ...newImages] }));
        };
        img.src = ev.target.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await reviewsApi.create({
        tourId: String(tourId),
        rating: form.rating,
        comment: form.text,
        photos: form.images,
      });
      await onSubmitted();
      setForm({ rating: 5, text: '', images: [] });
      toast(uiText('review_submitted', 'Review submitted!'), 'success');
    } catch { toast(uiText('review_error', 'Error submitting review.'), 'error'); }
  };

  return (
    <form onSubmit={submit} className="pdp-reviews__form">
      <h4 className="pdp-reviews__form-title">{uiText('write_review', 'Write a review')}</h4>
      <div className="pdp-reviews__form-row">
        <div>
          <label htmlFor="review-rating">{uiText('overall_rating', 'Overall')}</label>
          <select id="review-rating" value={form.rating} onChange={e => setForm(p => ({ ...p, rating: Number(e.target.value) }))}>
            {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} stars</option>)}
          </select>
        </div>
      </div>
      <div style={{ marginBottom: 'var(--space-4)' }}>
        <label>{uiText('add_photos', 'Add photos')} <span style={{ color: 'var(--text-light-muted)', fontSize: 'var(--text-ui-sm)', fontWeight: 400 }}>(Max 3)</span></label>
        {form.images.length > 0 && (
          <div className="pdp-reviews__upload-grid">
            {form.images.map((img, idx) => (
              <div key={idx} className="pdp-reviews__upload-thumb">
                <img src={img} alt="" />
                <button type="button" className="pdp-reviews__upload-remove"
                  onClick={() => setForm(p => ({ ...p, images: p.images.filter((_, i) => i !== idx) }))}>
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
        {form.images.length < 3 && (
          <>
            <input type="file" accept="image/*" multiple onChange={handleImageUpload} id="review-image-upload" style={{ display: 'none' }} />
            <label htmlFor="review-image-upload" className="pdp-reviews__upload-btn">
              <Plus size={16} /> {uiText('upload_photo', 'Upload photo')}
            </label>
          </>
        )}
      </div>
      <textarea value={form.text} onChange={e => setForm(p => ({ ...p, text: e.target.value }))}
        placeholder={uiText('review_placeholder', 'Share your experience...')} rows={4} required />
      <button type="submit" className="sl-btn sl-btn--lg sl-btn--primary" style={{ marginTop: 'var(--space-4)' }}>
        {uiText('submit_review', 'Submit review')}
      </button>
    </form>
  );
}
