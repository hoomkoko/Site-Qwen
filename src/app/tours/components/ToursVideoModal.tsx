'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { getEmbedUrl } from '../tourUtils';

type ToursVideoModalProps = {
  videoUrl: string;
  onClose: () => void;
};

export function ToursVideoModal({ videoUrl, onClose }: ToursVideoModalProps) {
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
      aria-label="Tour video"
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Close tour video"
        onClick={onClose}
        className="absolute top-5 right-5 z-[100001] flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white/20 text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none"
      >
        <X size={20} aria-hidden="true" />
      </button>
      <div
        className="aspect-video w-[90%] max-w-[1000px] overflow-hidden rounded-xl bg-black"
        onClick={(event) => event.stopPropagation()}
      >
        <iframe
          src={getEmbedUrl(videoUrl)}
          title="Tour Video"
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}
