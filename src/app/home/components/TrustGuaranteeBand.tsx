interface TrustGuaranteeBandProps {
  verifiedReviewCount: number;
  experiencesTotal: number;
  destinationsTotal: number;
}

export function TrustGuaranteeBand({
  verifiedReviewCount,
  experiencesTotal,
  destinationsTotal,
}: TrustGuaranteeBandProps) {
  const trustItems = [
    {
      label: 'Verified reviews',
      value: `${verifiedReviewCount.toLocaleString()}+`,
      detail: 'Real traveler feedback displayed across discovery and booking.',
    },
    {
      label: 'Curated experiences',
      value: `${experiencesTotal}+`,
      detail: 'Active inventory focused on Bosphorus, Istanbul, and premium local picks.',
    },
    {
      label: 'Searchable destinations',
      value: `${destinationsTotal}+`,
      detail: 'Destination-led browsing designed to shorten planning time.',
    },
    {
      label: 'Checkout confidence',
      value: 'Secure',
      detail: 'Clear totals, booking metadata, and payment reassurance in one flow.',
    },
  ];

  return (
    <section className="home-trust-band" aria-label="Booking guarantees and trust signals">
      <div className="container">
        <div className="home-trust-band__grid">
          {trustItems.map((item) => (
            <article key={item.label} className="home-trust-band__item">
              <span className="home-trust-band__label">{item.label}</span>
              <strong>{item.value}</strong>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
