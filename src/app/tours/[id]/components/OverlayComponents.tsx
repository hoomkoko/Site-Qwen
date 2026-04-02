'use client';
import React from 'react';
import { createPortal } from 'react-dom';
import {
  X, ChevronLeft, ChevronRight, LayoutGrid, Facebook, Twitter,
  Mail, MessageCircle, Link as LinkIcon, Copy, Check, PlayCircle,
} from 'lucide-react';
import { useTouchSwipe } from '../hooks/useTouchSwipe';
import { getVideoPlatform, getEmbedUrl } from './pdpUtils';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface LightboxItem { src: string; type: 'image' | 'video'; }

/* ==== GALLERY LIGHTBOX ==== */
interface GalleryLightboxProps {
  items: LightboxItem[];
  index: number;
  isOpen: boolean;
  gridView: boolean;
  onClose: () => void;
  onNav: (newIndex: number) => void;
  onToggleGrid: () => void;
}

export function GalleryLightbox({
  items, index, isOpen, gridView, onClose, onNav, onToggleGrid,
}: GalleryLightboxProps) {
  const swipe = useTouchSwipe(
    () => onNav((index + 1) % (items.length || 1)),
    () => onNav((index - 1 + (items.length || 1)) % (items.length || 1)),
  );

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className={`pdp-lightbox${gridView ? ' pdp-lightbox--grid' : ''}`} role="dialog" aria-modal="true" aria-label="Photo gallery">
      {/* Top bar */}
      <div className="pdp-lightbox__top">
        <span className="pdp-lightbox__counter">
          {gridView ? `${items.length} items` : `${index + 1} / ${items.length}`}
        </span>
        <div className="pdp-lightbox__top-actions">
          <button className="pdp-lightbox__btn" onClick={onToggleGrid} title={gridView ? 'Single view' : 'Grid view'}>
            <LayoutGrid size={18} />
          </button>
          <button className="pdp-lightbox__btn" onClick={onClose} aria-label="Close gallery">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Grid view */}
      {gridView ? (
        <div className="pdp-lightbox__grid">
          <div className="pdp-lightbox__grid-inner">
            {items.map((item, i) => (
              <div key={i} className="pdp-lightbox__grid-item"
                role="button" tabIndex={0}
                onClick={() => { onNav(i); onToggleGrid(); }}
                onKeyDown={e => e.key === 'Enter' && (onNav(i), onToggleGrid())}>
                {item.type === 'video' ? (
                  <div className="pdp-lightbox__grid-placeholder">
                    <PlayCircle size={40} style={{ color: 'white', opacity: 0.8 }} />
                  </div>
                ) : (
                  <img src={item.src} alt={`Gallery item ${i + 1}`} loading="lazy" />
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="pdp-lightbox__main" onClick={onClose} {...swipe}>
          <button className="pdp-lightbox__nav pdp-lightbox__nav--prev"
            onClick={e => { e.stopPropagation(); onNav((index - 1 + items.length) % items.length); }}
            aria-label="Previous">
            <ChevronLeft size={24} />
          </button>

          <div className="pdp-lightbox__media" onClick={e => e.stopPropagation()}>
            {(() => {
              const item = items[index];
              if (!item) return null;
              if (item.type === 'video') {
                const plat = getVideoPlatform(item.src);
                if (plat === 'mp4') return <video src={item.src} controls autoPlay />;
                return (
                  <iframe
                    src={getEmbedUrl(item.src)}
                    title="Tour video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                );
              }
              return <img src={item.src} alt={`Gallery ${index + 1}`} />;
            })()}
          </div>

          <button className="pdp-lightbox__nav pdp-lightbox__nav--next"
            onClick={e => { e.stopPropagation(); onNav((index + 1) % items.length); }}
            aria-label="Next">
            <ChevronRight size={24} />
          </button>
        </div>
      )}

      {/* Keyboard hints */}
      <div className="pdp-lightbox__hints">
        {[{ key: '←→', label: 'Navigate' }, { key: 'G', label: 'Grid' }, { key: 'Esc', label: 'Close' }].map(h => (
          <span key={h.key} className="pdp-lightbox__hint">
            <kbd>{h.key}</kbd>{h.label}
          </span>
        ))}
      </div>
    </div>,
    document.body
  );
}

/* ==== REVIEW IMAGE LIGHTBOX ==== */
interface ReviewLightboxProps {
  images: string[];
  index: number;
  isOpen: boolean;
  onClose: () => void;
  onNav: (newIndex: number) => void;
}

export function ReviewLightbox({ images, index, isOpen, onClose, onNav }: ReviewLightboxProps) {
  const swipe = useTouchSwipe(
    () => onNav((index + 1) % (images.length || 1)),
    () => onNav((index - 1 + (images.length || 1)) % (images.length || 1)),
  );

  if (!isOpen || !images.length || typeof document === 'undefined') return null;

  return createPortal(
    <div className="pdp-review-lightbox" role="dialog" aria-modal="true"
      onClick={onClose} {...swipe}>
      {images.length > 1 && (
        <button className="pdp-lightbox__nav pdp-lightbox__nav--prev"
          aria-label="Previous image"
          onClick={e => { e.stopPropagation(); onNav((index - 1 + images.length) % images.length); }}>
          <ChevronLeft size={24} />
        </button>
      )}

      <img src={images[index]} alt={`Review image ${index + 1}`} onClick={e => e.stopPropagation()} />

      {images.length > 1 && (
        <button className="pdp-lightbox__nav pdp-lightbox__nav--next"
          aria-label="Next image"
          onClick={e => { e.stopPropagation(); onNav((index + 1) % images.length); }}>
          <ChevronRight size={24} />
        </button>
      )}

      <button className="pdp-lightbox__btn pdp-review-lightbox__close" onClick={onClose} aria-label="Close">
        <X size={20} />
      </button>

      {images.length > 1 && (
        <div className="pdp-review-lightbox__counter">{index + 1} / {images.length}</div>
      )}
    </div>,
    document.body
  );
}

/* ==== SHARE MODAL ==== */
interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  tourTitle: string;
  currentUrl: string;
  t: (key: string) => string;
}

export function ShareModal({ isOpen, onClose, tourTitle, currentUrl, t }: ShareModalProps) {
  const [copied, setCopied] = React.useState(false);
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(tourTitle)}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(tourTitle + ' ' + currentUrl)}`,
    email: `mailto:?subject=${encodeURIComponent(tourTitle)}&body=${encodeURIComponent(currentUrl)}`,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="pdp-share" role="dialog" aria-modal="true" aria-label="Share tour" onClick={onClose}>
      <div className="pdp-share__card" onClick={e => e.stopPropagation()}>
        <button className="pdp-share__close" onClick={onClose} aria-label="Close share modal">
          <X size={18} />
        </button>
        <h3 className="pdp-share__title">{uiText('share_tour', 'Share this tour')}</h3>
        <div className="pdp-share__url-row">
          <div className="pdp-share__url-text"><LinkIcon size={16} /> {currentUrl}</div>
          <button className={`pdp-share__copy-btn${copied ? ' pdp-share__copy-btn--copied' : ''}`} onClick={handleCopy}>
            {copied ? <><Check size={16} /> {uiText('copied', 'Copied!')}</> : <><Copy size={16} /> {uiText('copy_link', 'Copy')}</>}
          </button>
        </div>
        <div className="pdp-share__socials">
          <a href={shareUrls.facebook} target="_blank" rel="noopener noreferrer" className="pdp-share__social pdp-share__social--fb">
            <Facebook size={20} /> Facebook
          </a>
          <a href={shareUrls.twitter} target="_blank" rel="noopener noreferrer" className="pdp-share__social pdp-share__social--tw">
            <Twitter size={20} /> X
          </a>
          <a href={shareUrls.whatsapp} target="_blank" rel="noopener noreferrer" className="pdp-share__social pdp-share__social--wa">
            <MessageCircle size={20} /> WhatsApp
          </a>
          <a href={shareUrls.email} className="pdp-share__social pdp-share__social--email">
            <Mail size={20} /> Email
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ==== VIDEO MODAL ==== */
interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
}

export function VideoModal({ isOpen, onClose, videoUrl }: VideoModalProps) {
  if (!isOpen || !videoUrl || typeof document === 'undefined') return null;

  const platform = getVideoPlatform(videoUrl);

  return createPortal(
    <div className="pdp-video-modal" role="dialog" aria-modal="true" aria-label="Tour video" onClick={onClose}>
      <button className="pdp-lightbox__btn pdp-video-modal__close" onClick={onClose} aria-label="Close video">
        <X size={20} />
      </button>
      <div className="pdp-video-modal__frame" onClick={e => e.stopPropagation()}>
        {platform === 'mp4' ? (
          <video src={videoUrl} controls autoPlay />
        ) : (
          <iframe
            src={getEmbedUrl(videoUrl)}
            title="Tour video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
      </div>
    </div>,
    document.body
  );
}
