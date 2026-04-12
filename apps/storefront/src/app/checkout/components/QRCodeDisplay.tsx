import Image from 'next/image';

export function QRCodeDisplay({ value, size = 160 }: { value: string; size?: number }) {
  const encoded = encodeURIComponent(value);
  const src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}&bgcolor=ffffff&color=1e3a5f&margin=10`;
  return (
    <Image
      src={src}
      alt="Booking QR Code"
      width={size}
      height={size}
      style={{ borderRadius: 8, display: 'block' }}
      unoptimized
    />
  );
}
