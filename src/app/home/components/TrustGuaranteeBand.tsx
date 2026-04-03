import { ShieldCheck, CalendarCheck, Headphones, BadgeDollarSign } from 'lucide-react';

const trustItems = [
  { icon: ShieldCheck, label: 'Expert Local Knowledge' },
  { icon: CalendarCheck, label: 'Free Cancellation' },
  { icon: Headphones, label: '24/7 Support' },
  { icon: BadgeDollarSign, label: 'Best Price Guarantee' },
];

export function TrustGuaranteeBand() {
  return (
    <section className="py-section hidden" aria-label="Booking guarantees">
      <div className="container">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {trustItems.map((item) => (
            <article key={item.label} className="flex flex-col items-center gap-3 text-center">
              <div className="bg-marine/10 text-marine inline-flex h-14 w-14 items-center justify-center rounded-full">
                <item.icon size={28} strokeWidth={1.6} />
              </div>
              <span className="text-foreground text-sm font-semibold">{item.label}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
