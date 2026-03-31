import { Phone, Compass, Star, CalendarCheck } from 'lucide-react';

const whyBookItems = [
  {
    icon: <Phone size={24} />,
    title: '24/7 Customer Support',
    description: 'No matter the time zone, our team is always here to help.',
    colorClass: 'home-why__icon--pink',
  },
  {
    icon: <Compass size={24} />,
    title: 'Local Experts',
    description: 'Access hidden bays and exclusive experiences known only to native captains.',
    colorClass: 'home-why__icon--teal',
  },
  {
    icon: <Star size={24} />,
    title: 'Verified Reviews',
    description: 'Plan and book with confidence using authentic reviews from real travelers.',
    colorClass: 'home-why__icon--amber',
  },
  {
    icon: <CalendarCheck size={24} />,
    title: 'Flexible Booking',
    description: 'Free cancellation and reserve-now-pay-later options on most experiences.',
    colorClass: 'home-why__icon--blue',
  },
];

export function WhyBookSeaLand() {
  return (
    <section className="home-why" aria-label="Why book with SeaLand">
      <div className="container">
        <h2 className="home-why__heading">Why Book with SeaLand?</h2>
        <div className="home-why__grid">
          {whyBookItems.map((item) => (
            <article key={item.title} className="home-why__item">
              <span className={`home-why__icon ${item.colorClass}`}>{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
