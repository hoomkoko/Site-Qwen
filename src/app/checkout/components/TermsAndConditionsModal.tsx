'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Check } from 'lucide-react';
import styles from '../checkout.module.css';

interface TermsAndConditionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAgree: () => void;
}

export function TermsAndConditionsModal({
  isOpen,
  onClose,
  onAgree,
}: TermsAndConditionsModalProps) {
  const [scrolledEnd, setScrolledEnd] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleClose = () => {
    setScrolledEnd(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setScrolledEnd(true);
      },
      { root: scrollRef.current, threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className={styles.tcOverlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.tcModal}>
        <div className={styles.tcModalHeader}>
          <h2 className={styles.tcModalTitle}>Terms and Conditions</h2>
          <button className={styles.tcModalClose} onClick={handleClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className={styles.tcScrollHint}>
          <span>\u2193 Scroll to bottom to agree</span>
        </div>
        <div className={styles.tcBody} ref={scrollRef}>
          <div className={styles.tcSection}>
            <h3>General Agreement</h3>
            <p>
              By booking with SEALAND TRIP, you confirm acceptance of these terms for yourself and
              all party members. A contract is formed when a confirmation invoice is issued.
              Governed by Turkish Tourism Laws and EU Directive 90/314.
            </p>
          </div>
          <div className={styles.tcSection}>
            <h3>Payment Terms</h3>
            <ul>
              <li>30% non-refundable deposit at confirmation.</li>
              <li>Final balance due 60 days before departure.</li>
              <li>All invoices in EUR (\u20AC).</li>
            </ul>
          </div>
          <div className={styles.tcSection}>
            <h3>Cancellations</h3>
            <ul>
              <li>60+ days before: 30% deposit forfeited.</li>
              <li>60\u201346 days: 50% penalty.</li>
              <li>45\u201331 days: 75% penalty.</li>
              <li>30 days or less: 100% penalty.</li>
            </ul>
          </div>
          <div className={styles.tcSection}>
            <h3>Liability</h3>
            <p>
              SEALAND TRIP is not responsible for losses from force majeure events. Comprehensive
              travel insurance is strongly recommended.
            </p>
          </div>
          <div ref={sentinelRef} className={styles.tcSentinel} aria-hidden="true" />
        </div>
        <div className={styles.tcModalFooter}>
          {!scrolledEnd && (
            <p className={styles.tcMustScroll}>\u2193 Scroll to bottom to enable Agree</p>
          )}
          <div className={styles.tcFooterBtns}>
            <button type="button" className={styles.tcBtnDecline} onClick={handleClose}>
              Decline
            </button>
            <button
              type="button"
              className={`${styles.tcBtnAgree}${scrolledEnd ? ' ' + styles.tcBtnAgreeEnabled : ''}`}
              disabled={!scrolledEnd}
              onClick={() => {
                onAgree();
                handleClose();
              }}
            >
              <Check size={15} /> I Agree
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
