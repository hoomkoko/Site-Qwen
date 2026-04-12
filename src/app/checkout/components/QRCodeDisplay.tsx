'use client';

import { QRCodeSVG } from 'qrcode.react';

export function QRCodeDisplay({ value, size = 160 }: { value: string; size?: number }) {
  return (
    <div style={{ borderRadius: 8, overflow: 'hidden', display: 'inline-block', lineHeight: 0 }}>
      <QRCodeSVG value={value} size={size} fgColor="#1e3a5f" bgColor="#ffffff" marginSize={2} />
    </div>
  );
}
