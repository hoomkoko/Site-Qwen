'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

const HOLD_KEY = 'cart_hold_start';
const HOLD_MINUTES = 30;

interface CartTimerProps {
  itemCount: number;
  onExpired?: () => void;
}

export default function CartTimer({ itemCount, onExpired }: CartTimerProps) {
  const [remaining, setRemaining] = useState(HOLD_MINUTES * 60);

  const getStartTime = useCallback(() => {
    if (typeof window === 'undefined') return Date.now();
    const saved = localStorage.getItem(HOLD_KEY);
    if (saved) return parseInt(saved, 10);
    const now = Date.now();
    localStorage.setItem(HOLD_KEY, String(now));
    return now;
  }, []);

  useEffect(() => {
    if (itemCount === 0) {
      localStorage.removeItem(HOLD_KEY);
      return;
    }

    const start = getStartTime();

    const tick = () => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const left = Math.max(0, HOLD_MINUTES * 60 - elapsed);
      setRemaining(left);
      if (left <= 0) {
        localStorage.removeItem(HOLD_KEY);
        onExpired?.();
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [itemCount, getStartTime, onExpired]);

  if (itemCount === 0) return null;

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const isUrgent = remaining < 300; // < 5 min

  return (
    <div
      className="cart-hold-banner"
      style={
        isUrgent ? { background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' } : undefined
      }
    >
      {isUrgent ? <AlertTriangle size={15} /> : <Clock size={15} />}
      <span>
        {remaining > 0 ? (
          <>
            We&apos;ll hold your spot for{' '}
            <strong>
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')} minutes.
            </strong>
          </>
        ) : (
          <strong>Your hold has expired. Items may no longer be reserved.</strong>
        )}
      </span>
    </div>
  );
}

/** Reset the cart hold timer (call when a new item is added) */
export function resetCartHoldTimer() {
  if (typeof window !== 'undefined') {
    localStorage.setItem(HOLD_KEY, String(Date.now()));
  }
}
