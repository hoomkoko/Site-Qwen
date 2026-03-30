'use client';

import Link from 'next/link';
import { Compass, Landmark, Mountain, Ship, Star, Sunset, Ticket, Utensils } from 'lucide-react';
import { useDiscoveryPreferences } from '@/context/DiscoveryPreferencesContext';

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
    <section className="home-intents" id="home-intents" aria-label="Quick intent shortcuts">
      <div className="container">
        <div className="home-intents__track" role="navigation" aria-label="Intent filters">
          {chips.map((chip) => (
            <Link
              key={`${chip.label}-${chip.href}`}
              href={chip.href}
              className={`home-intent-chip${preferredIntents.includes(chip.label) ? ' is-active' : ''}`}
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
