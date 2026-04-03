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

  return createPortal(
    <div className="pdp-video-modal" onClick={onClose}>
      <button className="pdp-lightbox__btn pdp-video-modal__close" onClick={onClose}>
        <X size={20} />
      </button>
      <div className="pdp-video-modal__frame" onClick={(e) => e.stopPropagation()}>
        {(() => {
          const platform = getVideoPlatform(videoUrl);
          if (platform === 'mp4') return <video src={videoUrl} controls autoPlay />;
          return (
            <iframe
              src={getEmbedUrl(videoUrl)}
              title="Tour Video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          );
        })()}
      </div>
    </div>,
    document.body
  );
}
