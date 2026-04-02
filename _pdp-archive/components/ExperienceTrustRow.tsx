'use client';
import React from 'react';

interface TrustItem {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  value: string;
}

interface Props {
  items: TrustItem[];
}

export function ExperienceTrustRow({ items }: Props) {
  return (
    <div className="pdp-trust" aria-label="Booking highlights">
      {items.slice(0, 5).map((item) => (
        <div key={item.label} className="pdp-trust__item">
          <div className={`pdp-trust__icon${item.label.toLowerCase().includes('cancel') ? '' : ' pdp-trust__icon--info'}`}>
            <item.icon size={16} />
          </div>
          <span>{item.value}</span>
        </div>
      ))}
    </div>
  );
}

export function QuickFactsChips({ items }: Props) {
  return (
    <div className="pdp-facts" aria-label="Quick facts">
      {items.map((item) => (
        <div key={item.label} className="pdp-facts__chip">
          <item.icon size={14} />
          <span><strong>{item.label}:</strong> {item.value}</span>
        </div>
      ))}
    </div>
  );
}
