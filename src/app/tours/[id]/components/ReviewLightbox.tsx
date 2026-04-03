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
    <div
      className="fixed inset-0 z-[100005] flex items-center justify-center bg-black/90"
      onClick={onClose}
      {...swipeHandlers}
    >
      {images.length > 1 && (
        <button
          className="absolute top-1/2 left-4 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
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
          className="absolute top-1/2 right-4 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
          onClick={(e) => {
            e.stopPropagation();
            onSetIdx((currentIdx + 1) % images.length);
          }}
        >
          <ChevronRight size={24} />
        </button>
      )}
      <button
        className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
        onClick={onClose}
      >
        <X size={20} />
      </button>
      {images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1 text-sm font-bold text-white backdrop-blur-sm">
          {currentIdx + 1} / {images.length}
        </div>
      )}
    </div>,
    document.body
  );
}
