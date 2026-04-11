'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Facebook,
  Twitter,
  Mail,
  MessageCircle,
  Link as LinkIcon,
  Copy,
  Check,
} from 'lucide-react';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  currentUrl: string;
  title: string;
  copied: boolean;
  onCopyLink: () => void;
  uiText: (key: string, fallback: string) => string;
}

export function ShareModal({
  open,
  onClose,
  currentUrl,
  title,
  copied,
  onCopyLink,
  uiText,
}: ShareModalProps) {
  if (!open || typeof document === 'undefined') return null;

  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(title)}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + currentUrl)}`,
    email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(currentUrl)}`,
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          onClick={onClose}
        >
          <X size={18} />
        </button>
        <h3 className="text-foreground mb-4 text-lg font-bold">
          {uiText('share_tour', 'Share this tour')}
        </h3>
        <div className="border-border bg-muted/50 mb-4 flex items-center gap-2 rounded-xl border p-3">
          <div className="text-muted-foreground flex flex-1 items-center gap-2 truncate text-sm">
            <LinkIcon size={16} /> {currentUrl}
          </div>
          <button
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${copied ? 'bg-green-500 text-white' : 'bg-marine hover:bg-marine/90 text-white'}`}
            onClick={onCopyLink}
          >
            {copied ? (
              <>
                <Check size={16} /> {uiText('copied', 'Copied!')}
              </>
            ) : (
              <>
                <Copy size={16} /> {uiText('copy_link', 'Copy')}
              </>
            )}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          <a
            href={shareUrls.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1.5 rounded-xl p-3 text-xs font-semibold text-[#1877F2] no-underline transition-colors hover:bg-[#1877F2]/10"
          >
            <Facebook size={20} /> Facebook
          </a>
          <a
            href={shareUrls.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground hover:bg-muted flex flex-col items-center gap-1.5 rounded-xl p-3 text-xs font-semibold no-underline transition-colors"
          >
            <Twitter size={20} /> X
          </a>
          <a
            href={shareUrls.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1.5 rounded-xl p-3 text-xs font-semibold text-[#25D366] no-underline transition-colors hover:bg-[#25D366]/10"
          >
            <MessageCircle size={20} /> WhatsApp
          </a>
          <a
            href={shareUrls.email}
            className="text-muted-foreground hover:bg-muted flex flex-col items-center gap-1.5 rounded-xl p-3 text-xs font-semibold no-underline transition-colors"
          >
            <Mail size={20} /> Email
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
}
