'use client';

import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export function CartTimer({ expiresAt }: { expiresAt: number }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, expiresAt - Date.now()));
  useEffect(() => {
    const id = setInterval(() => setRemaining(Math.max(0, expiresAt - Date.now())), 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  if (remaining <= 0) return null;
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const urgent = remaining < 5 * 60000;
  return (
    <div className={`co-cart-timer${urgent ? 'co-cart-timer--urgent' : ''}`}>
      <Clock size={14} />
      <span>
        Spots held for{' '}
        <strong>
          {mins}:{secs.toString().padStart(2, '0')}
        </strong>
      </span>
    </div>
  );
}
