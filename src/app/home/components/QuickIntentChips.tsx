'use client';

import Link from 'next/link';
import { Compass, Landmark, Mountain, Ship, Star, Sunset, Ticket, Utensils } from 'lucide-react';
import { useDiscoveryPreferences } from '@/stores/discoveryPreferences';

interface QuickIntentChip {
  icon: React.ReactNode;
  label: string;
  href: string;
}

interface QuickIntentChipsProps {
  chips?: QuickIntentChip[];
}

const defaultChips: QuickIntentChip[] = [
  { icon: <Ship size={16} />, label: 'Bosphorus Cruises', href: '/tours?q=bosphorus' },
  { icon: <Sunset size={16} />, label: 'Sunset Tours', href: '/tours?q=sunset' },
  { icon: <Utensils size={16} />, label: 'Dinner Cruises', href: '/tours?q=dinner cruise' },
  { icon: <Compass size={16} />, label: 'Day Trips', href: '/tours?q=day trip' },
  { icon: <Landmark size={16} />, label: 'Cultural Tours', href: '/tours?q=cultural' },
  { icon: <Mountain size={16} />, label: 'Adventure', href: '/tours?q=adventure' },
  { icon: <Star size={16} />, label: 'Top Rated', href: '/tours?sort=rating' },
  { icon: <Ticket size={16} />, label: 'Packages', href: '/packages' },
];

export function QuickIntentChips({ chips = defaultChips }: QuickIntentChipsProps) {
  const { preferredIntents, togglePreferredIntent } = useDiscoveryPreferences();

  return (
    <section className="bg-white py-4" id="home-intents" aria-label="Quick intent shortcuts">
      <div className="container">
        <div
          className="scrollbar-none flex gap-2.5 overflow-x-auto pb-0.5"
          role="navigation"
          aria-label="Intent filters"
        >
          {chips.map((chip) => (
            <Link
              key={`${chip.label}-${chip.href}`}
              href={chip.href}
              className={`font-ui inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[0.8rem] font-bold whitespace-nowrap no-underline transition-colors ${
                preferredIntents.includes(chip.label)
                  ? 'border-marine bg-marine text-white'
                  : 'border-border text-foreground hover:bg-marine/5 hover:text-marine bg-white'
              }`}
              onClick={() => togglePreferredIntent(chip.label)}
            >
              {chip.icon}
              <span>{chip.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
