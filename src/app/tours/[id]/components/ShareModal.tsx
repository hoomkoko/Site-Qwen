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
    <div className="pdp-share" onClick={onClose}>
      <div className="pdp-share__card" onClick={(e) => e.stopPropagation()}>
        <button className="pdp-share__close" onClick={onClose}>
          <X size={18} />
        </button>
        <h3 className="pdp-share__title">{uiText('share_tour', 'Share this tour')}</h3>
        <div className="pdp-share__url-row">
          <div className="pdp-share__url-text">
            <LinkIcon size={16} /> {currentUrl}
          </div>
          <button
            className={`pdp-share__copy-btn${copied ? 'pdp-share__copy-btn--copied' : ''}`}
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
        <div className="pdp-share__socials">
          <a
            href={shareUrls.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="pdp-share__social pdp-share__social--fb"
          >
            <Facebook size={20} /> Facebook
          </a>
          <a
            href={shareUrls.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="pdp-share__social pdp-share__social--tw"
          >
            <Twitter size={20} /> X
          </a>
          <a
            href={shareUrls.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="pdp-share__social pdp-share__social--wa"
          >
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
