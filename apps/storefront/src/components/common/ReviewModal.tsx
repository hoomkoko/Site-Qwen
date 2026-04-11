'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { Star, X, Gift } from 'lucide-react';
import { ApiError, reviewsApi, ApiBooking } from '@/lib/api-client';
import { toast } from '@/components/Toast';

interface ReviewModalProps {
  booking: ApiBooking;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReviewModal({ booking, onClose, onSuccess }: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const tourTitle = booking.tour?.title || 'Tour';
  const tourId = booking.tourId || booking.tour?.id || '';

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setPhotoFiles((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      setPhotos((prev) => [...prev, url]);
    });
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      toast('Please select a star rating.', 'warning');
      return;
    }
    if (!text.trim()) {
      toast('Please write a short review.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const CATS = [
        'QUALITY',
        'VALUE',
        'GUIDE',
        'MEETING_POINT',
        'ITINERARY',
        'DIFFICULTY',
      ] as const;
      const ratings = Object.fromEntries(CATS.map((c) => [c, rating])) as Record<
        (typeof CATS)[number],
        number
      >;
      const title =
        text.trim().length > 80 ? text.trim().slice(0, 77) + '...' : text.trim() || 'Review';
      const review = await reviewsApi.create({
        tourId,
        title,
        content: text.trim(),
        ratings,
        bookingId: booking.id,
      });
      if (photoFiles.length > 0 && review?.id) {
        try {
          await reviewsApi.uploadPhotos(review.id, photoFiles);
        } catch {
          /* photos failed but review saved */
        }
      }
      photos.forEach((u) => URL.revokeObjectURL(u));
      toast('Review submitted! Thank you.', 'success');
      onSuccess();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Failed to submit review.', 'error');
    }
    setLoading(false);
  };

  return (
    <div
      className="prof-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="prof-modal">
        <div className="prof-modal-header">
          <h3>
            <Star size={18} /> Leave a Review
          </h3>
          <button onClick={onClose} className="prof-modal-close">
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '1.5rem' }}>
          <p style={{ fontWeight: 700, color: 'var(--secondary)', marginBottom: '1rem' }}>
            {tourTitle}
          </p>

          {/* Star rating */}
          <div style={{ marginBottom: '1.25rem' }}>
            <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: 8 }}>
              Your rating *
            </p>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setRating(i)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                >
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill={(hovered || rating) >= i ? '#f59e0b' : 'none'}
                    stroke="#f59e0b"
                    strokeWidth="2"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </button>
              ))}
              {rating > 0 && (
                <span
                  style={{
                    fontSize: '0.82rem',
                    color: '#94a3b8',
                    alignSelf: 'center',
                    marginLeft: 4,
                  }}
                >
                  {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}
                </span>
              )}
            </div>
          </div>

          {/* Review text */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#475569',
                marginBottom: 6,
              }}
            >
              Your review *
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share your experience with other travelers..."
              rows={4}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1.5px solid #e2e8f0',
                borderRadius: 10,
                fontSize: '0.88rem',
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Photo upload */}
          <div style={{ marginBottom: '1.25rem' }}>
            <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: 8 }}>
              Add photos (optional)
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {photos.map((p, i) => (
                <div key={i} style={{ position: 'relative' }}>
                  <Image
                    src={p}
                    alt=""
                    width={64}
                    height={64}
                    style={{ borderRadius: 8, objectFit: 'cover' }}
                    unoptimized
                  />
                  <button
                    onClick={() => setPhotos((prev) => prev.filter((_, j) => j !== i))}
                    style={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      background: '#ef4444',
                      border: 'none',
                      borderRadius: '50%',
                      width: 18,
                      height: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'white',
                    }}
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              <button
                onClick={() => fileRef.current?.click()}
                style={{
                  width: 64,
                  height: 64,
                  border: '2px dashed #e2e8f0',
                  borderRadius: 8,
                  background: '#f8fafc',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94a3b8',
                  fontSize: '0.65rem',
                  gap: 3,
                }}
              >
                + Photo
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handlePhoto}
              />
            </div>
          </div>

          {/* Incentive hint */}
          <div
            style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: 10,
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Gift size={15} style={{ color: '#16a34a', flexShrink: 0 }} />
            <p style={{ fontSize: '0.78rem', color: '#166534', margin: 0 }}>
              <strong>Get 10% off your next booking</strong> by submitting this review!
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="prof-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button className="prof-btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
