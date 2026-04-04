'use client';

import React from 'react';
import Image from 'next/image';
import { Ticket, Download, Share2, X } from 'lucide-react';

import type { ApiBooking } from '@/lib/api-client';

interface VoucherModalProps {
  booking: ApiBooking;
  onClose: () => void;
}

export default function VoucherModal({ booking, onClose }: VoucherModalProps) {
  const refId = booking.id ? String(booking.id).slice(-8).toUpperCase() : 'N/A';
  const tourTitle = booking.tour?.title || 'Tour';
  const bookingDate = booking.createdAt
    ? new Date(booking.createdAt).toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  const qrData = `SEALAND:${refId}:${tourTitle}:${bookingDate}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrData)}&bgcolor=ffffff&color=1e3a5f`;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = `sealand-${refId}.png`;
    a.target = '_blank';
    a.click();
  };

  return (
    <div
      className="prof-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="prof-modal">
        <div className="prof-modal-header">
          <h3>
            <Ticket size={18} /> E-Ticket Voucher
          </h3>
          <button onClick={onClose} className="prof-modal-close">
            <X size={20} />
          </button>
        </div>
        <div className="prof-voucher">
          <div className="prof-voucher-header">
            <span className="prof-voucher-logo">⚓ SeaLand Trip</span>
            <span className="prof-voucher-ref">#{refId}</span>
          </div>
          <div className="prof-voucher-body">
            <div className="prof-voucher-info">
              <h4>{tourTitle}</h4>
              <p>📅 {bookingDate}</p>
              <p>
                👥 {booking.adultCount} Adult{booking.adultCount > 1 ? 's' : ''}
                {booking.childCount > 0
                  ? `, ${booking.childCount} Child${booking.childCount > 1 ? 'ren' : ''}`
                  : ''}
              </p>
              <p>💰 Total: ₺{booking.totalPrice?.toFixed(2)}</p>
              <span className="prof-voucher-status">✓ {booking.status}</span>
            </div>
            <Image
              src={qrUrl}
              alt="QR Code"
              className="prof-voucher-qr"
              width={220}
              height={220}
              unoptimized
            />
          </div>
          <div className="prof-voucher-footer">
            <button className="prof-voucher-action" onClick={handleDownload}>
              <Download size={14} /> Download
            </button>
            <button
              className="prof-voucher-action"
              onClick={() => {
                const msg = encodeURIComponent(
                  `🚢 SeaLand Trip booking confirmed!\nRef: ${refId}\n📅 ${bookingDate}\n🎫 ${tourTitle}`
                );
                window.open(`https://wa.me/?text=${msg}`, '_blank');
              }}
            >
              <Share2 size={14} /> Share
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
