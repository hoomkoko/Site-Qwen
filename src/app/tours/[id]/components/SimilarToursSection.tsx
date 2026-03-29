'use client';
import Image from 'next/image';
import Link from 'next/link';
import { resolveImage, RenderStars } from './pdpUtils';
import { useCurrency } from '@/context/CurrencyContext';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  allTours: any[];
  currentId: string | number;
  currentCategory: string;
  currentLocation: string;
  t: (key: string) => string;
}

export function SimilarToursSection({ allTours, currentId, currentCategory, currentLocation, t }: Props) {
  const { formatPrice } = useCurrency();
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  const similar = allTours
    .filter((tour: any) => {
      if (tour.id === currentId) return false;
      const cat = tour.category?.name || (typeof tour.category === 'string' ? tour.category : '');
      const loc = tour.location?.name  || (typeof tour.location  === 'string' ? tour.location  : '');
      return cat === currentCategory || loc === currentLocation;
    })
    .slice(0, 4);

  if (!similar.length) return null;

  return (
    <section className="pdp-similar" aria-label="Similar experiences">
      <h2 className="pdp-similar__title">{uiText('you_might_also_like', 'You Might Also Like')}</h2>
      <div className="pdp-similar__grid">
        {similar.map((st: any) => {
          const dp = st.adultDiscount > 0 ? (st.adultPrice || st.price) * (1 - st.adultDiscount / 100) : null;
          return (
            <Link key={st.id} href={`/tours/${st.slug || st.id}`} className="pdp-similar__card">
              <div className="pdp-similar__card-img">
                <Image src={resolveImage(st.mainImage || st.image)} alt={st.title} fill sizes="280px" style={{ objectFit: 'cover' }} />
                {st.badge && <span className="pdp-similar__card-badge">{st.badge}</span>}
              </div>
              <div className="pdp-similar__card-body">
                <p className="pdp-similar__card-cat">
                  {st.category?.name || (typeof st.category === 'string' ? st.category : '')}
                </p>
                <h3 className="pdp-similar__card-title">{st.title}</h3>
                <div className="pdp-similar__card-rating">
                  <RenderStars rating={Number(st.rating || 0)} className="pdp-similar__card-stars" size={12} />
                  <span className="pdp-similar__card-rating-num">{st.rating}</span>
                  <span className="pdp-similar__card-rating-count">
                    ({st.reviewCount || st.reviews?.length || 0})
                  </span>
                </div>
                <div className="pdp-similar__card-price">
                  {dp ? (
                    <>
                      <span className="pdp-similar__card-price-old">{formatPrice(st.adultPrice || st.price)}</span>
                      <span className="pdp-similar__card-price-new">{formatPrice(dp)}</span>
                    </>
                  ) : (
                    <span className="pdp-similar__card-price-new">
                      {uiText('from', 'From')} {formatPrice(st.adultPrice || st.price || st.basePrice)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
