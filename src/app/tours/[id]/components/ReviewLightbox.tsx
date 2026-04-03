'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface ReviewLightboxProps {
  open: boolean;
  images: string[];
  currentIdx: number;
  onClose: () => void;
  onSetIdx: (idx: number) => void;
  swipeHandlers: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
  };
}

export function ReviewLightbox({
  open,
  images,
  currentIdx,
  onClose,
  onSetIdx,
  swipeHandlers,
}: ReviewLightboxProps) {
  if (!open || images.length === 0 || typeof document === 'undefined') return null;

  return createPortal(
    <div className="pdp-review-lightbox" onClick={onClose} {...swipeHandlers}>
      {images.length > 1 && (
        <button
          className="pdp-lightbox__nav pdp-lightbox__nav--prev"
          onClick={(e) => {
            e.stopPropagation();
            onSetIdx((currentIdx - 1 + images.length) % images.length);
          }}
        >
          <ChevronLeft size={24} />
        </button>
      )}
      <div
        style={{
          position: 'relative',
          maxWidth: '90vw',
          maxHeight: '85vh',
          width: '90vw',
          height: '85vh',
        }}
      >
        <Image
          src={images[currentIdx]}
          alt=""
          fill
          style={{ objectFit: 'contain' }}
          unoptimized
          onClick={(e) => e.stopPropagation()}
        />
      </div>
      {images.length > 1 && (
        <button
          className="pdp-lightbox__nav pdp-lightbox__nav--next"
          onClick={(e) => {
            e.stopPropagation();
            onSetIdx((currentIdx + 1) % images.length);
          }}
        >
          <ChevronRight size={24} />
        </button>
      )}
      <button className="pdp-lightbox__btn pdp-review-lightbox__close" onClick={onClose}>
        <X size={20} />
      </button>
      {images.length > 1 && (
        <div className="pdp-review-lightbox__counter">
          {currentIdx + 1} / {images.length}
        </div>
      )}
    </div>,
    document.body
  );
}
