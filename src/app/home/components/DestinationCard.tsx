import Image from 'next/image';
import Link from 'next/link';
import type { HomeDestination } from '../types';

const DESTINATION_DESCRIPTORS: Record<string, string> = {
  'Istanbul': 'Where two continents meet',
  'Bosphorus': 'Istanbul\'s iconic waterway',
  'Cappadocia': 'Ancient valleys and balloon rides',
  'Antalya': 'Sun-kissed Mediterranean coast',
  'Ephesus': 'Ancient ruins at dusk',
  'Pamukkale': 'Cotton castles and thermal springs',
  'Bodrum': 'Aegean charm and nightlife',
  'Fethiye': 'Turquoise coast paradise',
  'Trabzon': 'Black Sea highland trails',
  'Izmir': 'Seaside bazaars and vibrant culture',
};

interface DestinationCardProps {
  destination: HomeDestination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  const href = destination.slug
    ? `/tours?location=${encodeURIComponent(destination.slug)}`
    : `/tours?q=${encodeURIComponent(destination.name)}`;

  const descriptor = DESTINATION_DESCRIPTORS[destination.name] || destination.country || '';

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
        {descriptor && <p className="home-destination-card__descriptor">{descriptor}</p>}
        <p className="home-destination-card__count">{destination.experienceCount} {destination.experienceCount === 1 ? 'experience' : 'experiences'}</p>
      </div>
    </Link>
  );
}
