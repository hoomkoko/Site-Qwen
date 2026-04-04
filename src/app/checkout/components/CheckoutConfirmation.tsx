'use client';

import { useRouter } from 'next/navigation';
import { Check, Calendar, MapPin, MessageCircle, Download, Gift } from 'lucide-react';
import { QRCodeDisplay } from './QRCodeDisplay';
import styles from '../checkout.module.css';

export interface ConfirmedBooking {
  orderId: string;
  customer?: { name: string; email: string };
  email: string;
  phone: string;
  items: Array<{
    title?: string;
    date?: string;
    time?: string;
    adultCount?: number;
    childCount?: number;
    language?: string;
    option?: { id?: string; label?: string } | null;
  }>;
  subtotal: number;
  promoCode: string | null;
  promoDiscount: number;
  tax: number;
  total: number;
  paymentMethod: string;
  status: string;
  meetingPoint: string;
}

interface CheckoutConfirmationProps {
  booking: ConfirmedBooking;
  formatPrice: (n: number) => string;
  isGuest: boolean;
}

export function CheckoutConfirmation({ booking, formatPrice, isGuest }: CheckoutConfirmationProps) {
  const router = useRouter();

  const qrValue = `${booking.orderId}|${booking.customer?.name}|${booking.items?.[0]?.title}|${booking.items?.[0]?.date}`;

  const buildIcal = () => {
    const item = booking.items?.[0];
    if (!item) return;
    const ds = (item.date || '').replace(/-/g, '');
    const ical = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SeaLand Trip//EN',
      'BEGIN:VEVENT',
      `UID:${booking.orderId}@sealandtrip.com`,
      `DTSTART:${ds}T${(item.time || '09:00').replace(':', '')}00`,
      `SUMMARY:${item.title}`,
      `DESCRIPTION:Booking ref: ${booking.orderId}`,
      `LOCATION:${booking.meetingPoint}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ical], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${booking.orderId}.ics`;
    a.click();
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.meetingPoint)}`;
  const waText = encodeURIComponent(
    `I just booked ${booking.items?.[0]?.title} with SeaLand Trip! Ref: ${booking.orderId}`
  );

  return (
    <div className={styles.pageConfirm}>
      <div className={styles.confirmCard}>
        <div className={styles.confirmHeader}>
          <div className={styles.confirmCheck}>
            <Check size={32} strokeWidth={3} />
          </div>
          <h1 className={styles.confirmTitle}>Booking Confirmed!</h1>
          <p className={styles.confirmRef}>
            Ref: <strong>{booking.orderId}</strong>
          </p>
          <p className={styles.confirmEmail}>
            Confirmation sent to <strong>{booking.email}</strong>
          </p>
        </div>

        <div className={styles.qrTicket}>
          <div className={styles.qrInfo}>
            <p className={styles.qrLabel}>E-TICKET</p>
            <p className={styles.qrRefSm}>{booking.orderId}</p>
            {booking.items?.map((item, i) => (
              <div key={i} className={styles.qrItem}>
                <strong>{item.title}</strong>
                <span>
                  {item.date}
                  {item.time ? ` \u00B7 ${item.time}` : ''}
                </span>
                <span>
                  {item.adultCount} Adult{item.adultCount !== 1 ? 's' : ''}
                  {(item.childCount ?? 0) > 0 ? ` \u00B7 ${item.childCount}C` : ''}
                </span>
                {item.language && <span>\uD83C\uDF10 {item.language}</span>}
                {item.option && <span>\uD83D\uDCE6 {item.option.label}</span>}
              </div>
            ))}
            <div className={styles.qrMeeting}>
              <MapPin size={13} />
              <span>{booking.meetingPoint}</span>
            </div>
            <div className={styles.qrTotal}>
              Total paid: <strong>{formatPrice(booking.total)}</strong>
            </div>
          </div>
          <div className={styles.qrCodeWrap}>
            <QRCodeDisplay value={qrValue} size={148} />
            <p className={styles.qrHint}>Scan at meeting point</p>
          </div>
        </div>

        <div className={styles.confirmActions}>
          <button className={styles.confirmBtn} onClick={buildIcal}>
            <Calendar size={15} /> Add to Calendar
          </button>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={styles.confirmBtn}>
            <MapPin size={15} /> Meeting Point
          </a>
          <a
            href={`https://wa.me/?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.confirmBtn} ${styles.confirmBtnWa}`}
          >
            <MessageCircle size={15} /> Share
          </a>
          <button className={styles.confirmBtn} onClick={() => window.print()}>
            <Download size={15} /> Download
          </button>
        </div>

        {isGuest && (
          <div className={styles.accountOffer}>
            <Gift size={18} />
            <div>
              <p className={styles.accountOfferTitle}>Save your booking to an account</p>
              <p className={styles.accountOfferSub}>
                Track bookings, reschedule and get exclusive offers
              </p>
            </div>
            <button className={styles.accountOfferBtn} onClick={() => router.push('/profile')}>
              Create Account
            </button>
          </div>
        )}

        <button className={styles.confirmExplore} onClick={() => router.push('/tours')}>
          Explore More Tours
        </button>
      </div>
    </div>
  );
}
