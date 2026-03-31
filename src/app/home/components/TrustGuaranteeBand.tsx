import { ShieldCheck, CalendarCheck, Headphones, BadgeDollarSign } from 'lucide-react';

const trustItems = [
  { icon: ShieldCheck, label: 'Expert Local Knowledge' },
  { icon: CalendarCheck, label: 'Free Cancellation' },
  { icon: Headphones, label: '24/7 Support' },
  { icon: BadgeDollarSign, label: 'Best Price Guarantee' },
];

export function TrustGuaranteeBand() {
  return (
    <section className="home-trust-band" aria-label="Booking guarantees">
      <div className="container">
        <div className="home-trust-band__grid">
          {trustItems.map((item) => (
            <article key={item.label} className="home-trust-band__item">
              <div className="home-trust-band__icon-circle">
                <item.icon size={28} strokeWidth={1.6} />
              </div>
              <span className="home-trust-band__label">{item.label}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
