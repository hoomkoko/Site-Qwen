import Link from 'next/link';
import { Compass, Landmark, Mountain, Ship, Sunset, Ticket, Utensils } from 'lucide-react';
import type { HomeCategory } from '../types';

interface CategoryCardProps {
  category: HomeCategory;
}

const iconMap: Record<string, React.ReactNode> = {
  'sunset cruises': <Sunset size={20} />,
  'dinner shows': <Utensils size={20} />,
  'private yachts': <Ship size={20} />,
  'city tours': <Landmark size={20} />,
  activities: <Ticket size={20} />,
  adventure: <Mountain size={20} />,
};

export function CategoryCard({ category }: CategoryCardProps) {
  const icon = iconMap[category.name.toLowerCase()] || <Compass size={20} />;

  return (
    <Link href={`/tours?category=${encodeURIComponent(category.name)}`} className="home-category-card">
      <span className="home-category-card__icon">{icon}</span>
      <h3>{category.name}</h3>
      <p>{category.experienceCount} {category.experienceCount === 1 ? 'experience' : 'experiences'}</p>
    </Link>
  );
}
