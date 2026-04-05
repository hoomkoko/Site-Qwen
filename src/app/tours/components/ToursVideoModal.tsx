'use client';

import { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import { getEmbedUrl } from '../tourUtils';

type ToursVideoModalProps = {
  videoUrl: string;
  videoTitle?: string | null;
  onClose: () => void;
};

export function ToursVideoModal({ videoUrl, videoTitle, onClose }: ToursVideoModalProps) {
  const titleId = useId();
  const resolvedTitle = videoTitle?.trim() || 'Selected tour';

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/90 p-4"
      onClick={onClose}
    >
      <h2 id={titleId} className="sr-only">
        Video preview for {resolvedTitle}
      </h2>
      <button
        type="button"
        aria-label={`Close video preview for ${resolvedTitle}`}
        onClick={onClose}
        className="absolute top-5 right-5 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white/20 text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none"
      >
        <X size={20} aria-hidden="true" />
      </button>
      <div
        className="aspect-video w-[90%] max-w-[1000px] overflow-hidden rounded-xl bg-black"
        onClick={(event) => event.stopPropagation()}
      >
        <iframe
          src={getEmbedUrl(videoUrl)}
          title={`Video preview for ${resolvedTitle}`}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}
