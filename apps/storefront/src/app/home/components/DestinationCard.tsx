import Image from 'next/image';
import Link from 'next/link';
import type { HomeDestination } from '../types';

interface DestinationCardProps {
  destination: HomeDestination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  const locationFilter = destination.slug || destination.name;

  return (
    <Link
      href={`/tours?location=${encodeURIComponent(locationFilter)}`}
      className="home-destination-card destination-card group relative aspect-4/5 snap-start overflow-hidden rounded-3xl text-white no-underline"
    >
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src={destination.image || '/images/placeholder.jpg'}
          alt={destination.name}
          fill
          sizes="(max-width: 768px) 70vw, (max-width: 1280px) 33vw, 22vw"
          className="destination-card-image object-cover"
        />
      </div>
      <div className="home-destination-card__overlay absolute inset-0 z-1 flex flex-col justify-end bg-linear-to-t from-black/80 via-transparent to-transparent p-6">
        <p className="home-destination-card__eyebrow m-0 mb-0.5 text-[0.625rem] font-bold tracking-[0.2em] text-white/80! uppercase">
          {destination.region || 'Turkey'}
        </p>
        <h3 className="home-destination-card__title m-0 text-xl! text-white!">
          {destination.name}
        </h3>
      </div>
    </Link>
  );
}
