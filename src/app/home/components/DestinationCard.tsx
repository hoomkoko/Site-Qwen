import Image from 'next/image';
import Link from 'next/link';
import type { HomeDestination } from '../types';

interface DestinationCardProps {
  destination: HomeDestination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  return (
    <Link href={`/tours?location=${encodeURIComponent(destination.name)}`} className="home-destination-card group">
      <div className="home-destination-card__image">
        <Image
          src={destination.image || '/images/1.jpg'}
          alt={destination.name}
          fill
          sizes="(max-width: 768px) 70vw, (max-width: 1280px) 33vw, 22vw"
          style={{ objectFit: 'cover', transition: 'transform 700ms ease' }}
          className="group-hover:scale-110"
        />
      </div>
      <div className="home-destination-card__overlay">
        <p className="home-destination-card__region">{destination.region || 'Turkey'}</p>
        <h3>{destination.name}</h3>
      </div>
    </Link>
  );
}
