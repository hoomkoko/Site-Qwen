'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { getVideoPlatform, getEmbedUrl } from './pdpUtils';

interface VideoModalProps {
  open: boolean;
  videoUrl: string;
  onClose: () => void;
}

export function VideoModal({ open, videoUrl, onClose }: VideoModalProps) {
  if (!open || !videoUrl || typeof document === 'undefined') return null;

  const platform = getVideoPlatform(videoUrl);

  return createPortal(
    <div
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
        onClick={onClose}
        aria-label="Close video modal"
      >
        <X size={20} />
      </button>
      <div
        className="relative aspect-video w-full max-w-4xl overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {platform === 'mp4' ? (
          <video src={videoUrl} className="h-full w-full bg-black" controls autoPlay playsInline />
        ) : (
          <iframe
            src={getEmbedUrl(videoUrl, { autoplay: true })}
            title="Tour Video"
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
      </div>
    </div>,
    document.body
  );
}
