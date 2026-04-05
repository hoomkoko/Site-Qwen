'use client';

import Link from 'next/link';
import { Compass, Landmark, Mountain, Ship, Star, Sunset, Ticket, Utensils } from 'lucide-react';
import { useDiscoveryPreferences } from '@/stores/discoveryPreferences';
import { useI18n } from '@/context/I18nContext';

interface QuickIntentChip {
  icon: React.ReactNode;
  labelKey: string;
  href: string;
}

interface QuickIntentChipsProps {
  chips?: QuickIntentChip[];
}

const defaultChips: QuickIntentChip[] = [
  { icon: <Ship size={16} />, labelKey: 'chips_bosphorus', href: '/tours?q=bosphorus' },
  { icon: <Sunset size={16} />, labelKey: 'chips_sunset', href: '/tours?q=sunset' },
  { icon: <Utensils size={16} />, labelKey: 'chips_dinner', href: '/tours?q=dinner cruise' },
  { icon: <Compass size={16} />, labelKey: 'chips_daytrips', href: '/tours?q=day trip' },
  { icon: <Landmark size={16} />, labelKey: 'chips_cultural', href: '/tours?q=cultural' },
  { icon: <Mountain size={16} />, labelKey: 'chips_adventure', href: '/tours?q=adventure' },
  { icon: <Star size={16} />, labelKey: 'chips_toprated', href: '/tours?sort=rating' },
  { icon: <Ticket size={16} />, labelKey: 'chips_packages', href: '/packages' },
];

export function QuickIntentChips({ chips = defaultChips }: QuickIntentChipsProps) {
  const { preferredIntents, togglePreferredIntent } = useDiscoveryPreferences();
  const { t } = useI18n();

  return (
    <section className="bg-white py-4" id="home-intents" aria-label="Quick intent shortcuts">
      <div className="container">
        <div
          className="scrollbar-none flex gap-2.5 overflow-x-auto pb-0.5"
          role="navigation"
          aria-label="Intent filters"
        >
          {chips.map((chip) => {
            const label = t(chip.labelKey);
            return (
              <Link
                key={`${chip.labelKey}-${chip.href}`}
                href={chip.href}
                className={`font-ui inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[0.8rem] font-bold whitespace-nowrap no-underline transition-colors ${
                  preferredIntents.includes(label)
                    ? 'border-marine bg-marine text-white'
                    : 'border-border text-foreground hover:bg-marine/5 hover:text-marine bg-white'
                }`}
                onClick={() => togglePreferredIntent(label)}
              >
                {chip.icon}
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
