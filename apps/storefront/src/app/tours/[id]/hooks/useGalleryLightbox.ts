'use client';
import { useState, useCallback, useMemo } from 'react';
import { useEffect } from 'react';

export interface LightboxItem {
  src: string;
  type: 'image' | 'video';
}

export interface UseGalleryLightboxResult {
  lightboxOpen: boolean;
  lightboxIdx: number;
  lightboxGridView: boolean;
  videoModalOpen: boolean;
  shareModalOpen: boolean;
  copied: boolean;
  setLightboxOpen: (v: boolean) => void;
  setLightboxIdx: React.Dispatch<React.SetStateAction<number>>;
  setLightboxGridView: React.Dispatch<React.SetStateAction<boolean>>;
  setVideoModalOpen: (v: boolean) => void;
  setShareModalOpen: (v: boolean) => void;
  setCopied: (v: boolean) => void;
  items: LightboxItem[];
}

import React from 'react';

interface TourForGallery {
  mainImage?: string | null;
  gallery?: string[];
  videoUrl?: string | null;
  videos?: string[];
}

export function useGalleryLightbox(tour: TourForGallery | null): UseGalleryLightboxResult {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [lightboxGridView, setLightboxGridView] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const items: LightboxItem[] = useMemo(() => {
    if (!tour) return [];
    const galleryImgs = [tour.mainImage, ...(tour.gallery || [])].filter(Boolean) as string[];
    const out: LightboxItem[] = galleryImgs.map((src) => ({ src, type: 'image' }));
    if (tour.videoUrl) out.push({ src: tour.videoUrl, type: 'video' });
    if (tour.videos?.length)
      (tour.videos as string[]).forEach((v) => out.push({ src: v, type: 'video' }));
    return out;
  }, [tour]);

  /* Keyboard navigation */
  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxGridView(false);
      }
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i - 1 + (items.length || 1)) % (items.length || 1));
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % (items.length || 1));
      if (e.key === 'g' || e.key === 'G') setLightboxGridView((v) => !v);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightboxOpen, items.length]);

  const closeLightbox = useCallback((v: boolean) => {
    setLightboxOpen(v);
    if (!v) setLightboxGridView(false);
  }, []);

  return {
    lightboxOpen,
    lightboxIdx,
    lightboxGridView,
    videoModalOpen,
    shareModalOpen,
    copied,
    setLightboxOpen: closeLightbox,
    setLightboxIdx,
    setLightboxGridView,
    setVideoModalOpen,
    setShareModalOpen,
    setCopied,
    items,
  };
}
