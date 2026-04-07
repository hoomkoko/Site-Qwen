'use client';

import Link from 'next/link';
import { Crown, Landmark, Plane, Ship, Utensils, Users } from 'lucide-react';
import { useDiscoveryPreferences } from '@/stores/discoveryPreferences';
import { useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface QuickIntentChip {
  id: string;
  icon: React.ReactNode;
  label: string;
  labelKey?: string;
  href: string;
}

interface QuickIntentChipsProps {
  chips?: QuickIntentChip[];
  tone?: 'default' | 'hero';
  className?: string;
}

const defaultChips: QuickIntentChip[] = [
  {
    id: 'bosphorus-cruises',
    icon: <Ship size={16} />,
    label: 'Bosphorus Cruises',
    labelKey: 'chips_bosphorus',
    href: '/tours?q=bosphorus',
  },
  {
    id: 'private-yacht',
    icon: <Crown size={16} />,
    label: 'Private Yacht',
    labelKey: 'chips_private_yacht',
    href: '/tours?q=private yacht',
  },
  {
    id: 'city-tours',
    icon: <Landmark size={16} />,
    label: 'City Tours',
    labelKey: 'chips_city_tours',
    href: '/tours?q=city tour',
  },
  {
    id: 'airport-transfer',
    icon: <Plane size={16} />,
    label: 'Airport Transfer',
    labelKey: 'chips_airport_transfer',
    href: '/tours?q=airport transfer',
  },
  {
    id: 'dinner-cruise',
    icon: <Utensils size={16} />,
    label: 'Dinner Cruise',
    labelKey: 'chips_dinner_cruise',
    href: '/tours?q=dinner cruise',
  },
  {
    id: 'group-booking',
    icon: <Users size={16} />,
    label: 'Group Booking',
    labelKey: 'chips_group_booking',
    href: '/tours?q=group booking',
  },
];

export function QuickIntentChips({
  chips = defaultChips,
  tone = 'default',
  className,
}: QuickIntentChipsProps) {
  const { preferredIntents, togglePreferredIntent } = useDiscoveryPreferences();
  const { t } = useI18n();

  return (
    <div
      className={cn(
        tone === 'hero'
          ? 'flex flex-wrap items-center justify-center gap-2.5'
          : 'scrollbar-none flex gap-2.5 overflow-x-auto pb-0.5',
        className
      )}
      role="navigation"
      aria-label="Intent filters"
    >
      {chips.map((chip) => {
        const translated = chip.labelKey ? t(chip.labelKey) : chip.label;
        const label = translated === chip.labelKey ? chip.label : translated;
        const isActive = preferredIntents.includes(chip.id);

        return (
          <Button
            key={chip.id}
            asChild
            variant={tone === 'hero' ? 'on-dark' : 'outline'}
            size="sm"
            pill
            className={cn(
              'font-ui h-10 gap-1.5 px-4 text-[0.8rem] font-bold whitespace-nowrap no-underline transition-[transform,background-color,border-color,color,box-shadow] duration-200 hover:-translate-y-0.5',
              tone === 'hero'
                ? 'border-white/18 bg-white/12 text-white shadow-[0_12px_34px_rgba(8,27,48,0.18)] backdrop-blur-md hover:border-white/30 hover:bg-white/18 hover:text-white'
                : 'border-border text-foreground hover:bg-marine/5 hover:text-marine bg-white shadow-none',
              isActive &&
                (tone === 'hero'
                  ? 'border-white bg-white text-slate-900 shadow-[0_16px_40px_rgba(8,27,48,0.24)] hover:bg-white hover:text-slate-900'
                  : 'border-marine bg-marine hover:bg-marine text-white hover:text-white')
            )}
          >
            <Link href={chip.href} onClick={() => togglePreferredIntent(chip.id)}>
              {chip.icon}
              <span>{label}</span>
            </Link>
          </Button>
        );
      })}
    </div>
  );
}
