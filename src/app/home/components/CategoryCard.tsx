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
    <Link
      href={`/tours?category=${encodeURIComponent(category.name)}`}
      className="border-border hover:border-marine flex flex-col gap-1.5 rounded-2xl border bg-white p-4 no-underline transition-all hover:shadow-md"
    >
      <span className="bg-marine/10 text-marine inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl">
        {icon}
      </span>
      <h3 className="m-0 text-base font-bold">{category.name}</h3>
      <p className="text-muted-foreground m-0 text-sm">
        {category.experienceCount} {category.experienceCount === 1 ? 'experience' : 'experiences'}
      </p>
    </Link>
  );
}
