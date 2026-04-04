import { useState, useMemo } from 'react';
import { useRef } from 'react';

export interface BookingCounts {
  adult: number;
  child: number;
  infant: number;
  hours: number;
}

export interface UseBookingStateResult {
  counts: BookingCounts;
  bookDate: string;
  selectedOptionId: number;
  availabilityChecked: boolean;
  selectedTime: string | null;
  selectedLang: string | null;
  selectedAddons: string[];
  bookingAnswers: Record<string, string>;
  guestsOpen: boolean;
  dateOpen: boolean;
  langOpen: boolean;
  guestsPos: React.CSSProperties;
  datePos: React.CSSProperties;
  langPos: React.CSSProperties;
  guestsPillRef: React.RefObject<HTMLButtonElement | null>;
  datePillRef: React.RefObject<HTMLButtonElement | null>;
  langPillRef: React.RefObject<HTMLButtonElement | null>;
  setBookDate: (d: string) => void;
  setSelectedOptionId: (id: number) => void;
  setAvailabilityChecked: (v: boolean) => void;
  setSelectedTime: (t: string | null) => void;
  setSelectedLang: (l: string | null) => void;
  setSelectedAddons: React.Dispatch<React.SetStateAction<string[]>>;
  setBookingAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setGuestsOpen: (v: boolean) => void;
  setDateOpen: (v: boolean) => void;
  setLangOpen: (v: boolean) => void;
  setGuestsPos: (pos: React.CSSProperties) => void;
  setDatePos: (pos: React.CSSProperties) => void;
  setLangPos: (pos: React.CSSProperties) => void;
  updateCount: (type: string, inc: boolean) => void;
  totalPrice: number;
  addonsTotal: number;
}

function snapshotPopupPos(ref: React.RefObject<HTMLElement | null>): React.CSSProperties {
  if (!ref.current) return {};
  const r = ref.current.getBoundingClientRect();
  return { position: 'fixed', top: r.bottom + 8, left: r.left, width: r.width, zIndex: 100003 };
}

import React from 'react';

interface TourOption {
  price?: number;
  childPrice?: number;
}

interface TourForPricing {
  pricingType?: string | null;
  price?: number;
  basePrice?: number;
  adultPrice?: number | null;
  adultDiscount?: number | null;
  childPrice?: number | null;
  childDiscount?: number | null;
  infantPrice?: number | null;
  infantDiscount?: number | null;
  options?: TourOption[];
}

interface TourAddon {
  id: string;
  price: number;
  perPerson?: boolean;
}

export function useBookingState(tour: TourForPricing | null): UseBookingStateResult {
  const today = new Date().toISOString().split('T')[0];

  const [counts, setCounts] = useState<BookingCounts>({ adult: 2, child: 0, infant: 0, hours: 1 });
  const [bookDate, setBookDate] = useState(today);
  const [selectedOptionId, setSelectedOptionId] = useState(0);
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<string | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [bookingAnswers, setBookingAnswers] = useState<Record<string, string>>({});
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [guestsPos, setGuestsPos] = useState<React.CSSProperties>({});
  const [datePos, setDatePos] = useState<React.CSSProperties>({});
  const [langPos, setLangPos] = useState<React.CSSProperties>({});
  const guestsPillRef = useRef<HTMLButtonElement>(null);
  const datePillRef = useRef<HTMLButtonElement>(null);
  const langPillRef = useRef<HTMLButtonElement>(null);

  const updateCount = (type: string, inc: boolean) => {
    setCounts((prev) => {
      const val = prev[type as keyof BookingCounts];
      if (inc) return { ...prev, [type]: val + 1 };
      if (type === 'adult' && val <= 1) return prev;
      if (type === 'hours' && val <= 1) return prev;
      if (val <= 0) return prev;
      return { ...prev, [type]: val - 1 };
    });
  };

  const tourAddons: TourAddon[] = useMemo(() => [], []);

  const { totalPrice, addonsTotal } = useMemo(() => {
    let addonsTotal = 0;
    tourAddons.forEach((addon) => {
      if (selectedAddons.includes(addon.id))
        addonsTotal += addon.perPerson ? addon.price * counts.adult : addon.price;
    });

    let totalPrice = 0;
    if (!tour) return { totalPrice, addonsTotal };

    const activeOption = (tour.options || [])[selectedOptionId] ?? null;

    if (tour.pricingType === 'PER_HOUR') {
      const baseP = activeOption?.price || tour.basePrice || 0;
      totalPrice = counts.hours * Math.max(0, baseP) + addonsTotal;
    } else {
      const adP = activeOption?.price || tour.adultPrice || tour.price || 0;
      const adDiscountPct = activeOption ? 0 : tour.adultDiscount || 0;
      const chP = activeOption?.childPrice || tour.childPrice || 0;
      const chDiscountPct = activeOption ? 0 : tour.childDiscount || 0;
      const inP = tour.infantPrice || 0;
      const inDiscountPct = tour.infantDiscount || 0;
      totalPrice =
        counts.adult * Math.max(0, adP * (1 - adDiscountPct / 100)) +
        counts.child * Math.max(0, chP * (1 - chDiscountPct / 100)) +
        counts.infant * Math.max(0, inP * (1 - inDiscountPct / 100)) +
        addonsTotal;
    }
    return { totalPrice, addonsTotal };
  }, [tour, counts, selectedOptionId, selectedAddons, tourAddons]);

  const openGuests = (v: boolean) => {
    if (v) setGuestsPos(snapshotPopupPos(guestsPillRef));
    setGuestsOpen(v);
  };
  const openDate = (v: boolean) => {
    if (v) setDatePos(snapshotPopupPos(datePillRef));
    setDateOpen(v);
  };
  const openLang = (v: boolean) => {
    if (v) setLangPos(snapshotPopupPos(langPillRef));
    setLangOpen(v);
  };

  return {
    counts,
    bookDate,
    selectedOptionId,
    availabilityChecked,
    selectedTime,
    selectedLang,
    selectedAddons,
    bookingAnswers,
    guestsOpen,
    dateOpen,
    langOpen,
    guestsPos,
    datePos,
    langPos,
    guestsPillRef,
    datePillRef,
    langPillRef,
    setBookDate,
    setSelectedOptionId,
    setAvailabilityChecked,
    setSelectedTime,
    setSelectedLang,
    setSelectedAddons,
    setBookingAnswers,
    setGuestsOpen: openGuests,
    setDateOpen: openDate,
    setLangOpen: openLang,
    setGuestsPos,
    setDatePos,
    setLangPos,
    updateCount,
    totalPrice,
    addonsTotal,
  };
}
