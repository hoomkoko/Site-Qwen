import Link from 'next/link';
import { Mail, MessageCircle, Phone } from 'lucide-react';

export function SupportChannelsCard() {
  return (
    <aside className="home-support-card" aria-label="Support channels">
      <h3>Need help before booking?</h3>
      <p>Our team can help with itinerary fit, private options, and booking questions.</p>

      <div className="home-support-card__channels">
        <Link href="https://wa.me/905439366370" target="_blank" rel="noopener noreferrer" className="home-support-channel">
          <span className="home-support-channel__icon home-support-channel__icon--wa">
            <MessageCircle size={18} />
          </span>
          <span>
            <em>WhatsApp</em>
            <strong>+90 543 936 63 70</strong>
          </span>
        </Link>

        <Link href="mailto:info@sealandtrip.com" className="home-support-channel">
          <span className="home-support-channel__icon home-support-channel__icon--mail">
            <Mail size={18} />
          </span>
          <span>
            <em>Email</em>
            <strong>info@sealandtrip.com</strong>
          </span>
        </Link>

        <Link href="/contact" className="home-support-channel">
          <span className="home-support-channel__icon home-support-channel__icon--phone">
            <Phone size={18} />
          </span>
          <span>
            <em>Contact page</em>
            <strong>Open support form</strong>
          </span>
        </Link>
      </div>
    </aside>
  );
}
