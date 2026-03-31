import Image from 'next/image';
import Link from 'next/link';
import type { HomeDestination } from '../types';

interface DestinationCardProps {
  destination: HomeDestination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  const href = destination.slug
    ? `/tours?location=${encodeURIComponent(destination.slug)}`
    : `/tours?q=${encodeURIComponent(destination.name)}`;

  return (
    <Link href={href} className="home-destination-card">
      <div className="home-destination-card__image">
        <Image
          src={destination.image || '/images/1.jpg'}
          alt={destination.name}
          fill
          sizes="(max-width: 768px) 70vw, (max-width: 1280px) 33vw, 22vw"
          style={{ objectFit: 'cover' }}
        />
      </div>
      <div className="home-destination-card__overlay">
        <h3>{destination.name}</h3>
        <p>{destination.experienceCount} {destination.experienceCount === 1 ? 'experience' : 'experiences'}</p>
      </div>
    </Link>
  );
}
