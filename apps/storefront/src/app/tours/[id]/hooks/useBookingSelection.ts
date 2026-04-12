import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import React from 'react';
import type { TourPdpViewModel, PdpAddon, TourOptionViewModel } from '../lib/pdp-view-model';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface BookingCounts {
  adult: number;
  child: number;
  infant: number;
  hours: number;
}

function snapshotPopupPos(ref: React.RefObject<HTMLElement | null>): React.CSSProperties {
  if (!ref.current) return {};
  const r = ref.current.getBoundingClientRect();
  return { position: 'fixed', top: r.bottom + 8, left: r.left, width: r.width, zIndex: 100003 };
}

export interface UseBookingSelectionResult {
  // Counts
  counts: BookingCounts;
  updateCount: (type: string, inc: boolean) => void;

  // Selections
  bookDate: string;
  setBookDate: (d: string) => void;
  selectedOptionIdx: number;
  setSelectedOptionIdx: (idx: number) => void;
  activeOption: TourOptionViewModel | null;
  availabilityChecked: boolean;
  setAvailabilityChecked: (v: boolean) => void;
  selectedTime: string | null;
  setSelectedTime: (t: string | null) => void;
  selectedLang: string | null;
  setSelectedLang: (l: string | null) => void;
  selectedAddons: string[];
  setSelectedAddons: React.Dispatch<React.SetStateAction<string[]>>;
  bookingAnswers: Record<string, string>;
  setBookingAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;

  // Derived data
  timeSlots: string[];
  availableLanguages: string[];
  totalPrice: number;
  addonsTotal: number;

  // Dropdown pill state
  guestsOpen: boolean;
  dateOpen: boolean;
  langOpen: boolean;
  guestsPos: React.CSSProperties;
  datePos: React.CSSProperties;
  langPos: React.CSSProperties;
  guestsPillRef: React.RefObject<HTMLButtonElement | null>;
  datePillRef: React.RefObject<HTMLButtonElement | null>;
  langPillRef: React.RefObject<HTMLButtonElement | null>;
  setGuestsOpen: (v: boolean) => void;
  setDateOpen: (v: boolean) => void;
  setLangOpen: (v: boolean) => void;
  setGuestsPos: (pos: React.CSSProperties) => void;
  setDatePos: (pos: React.CSSProperties) => void;
  setLangPos: (pos: React.CSSProperties) => void;
  closeAllDropdowns: () => void;
}

export function useBookingSelection(vm: TourPdpViewModel | null): UseBookingSelectionResult {
  const today = new Date().toISOString().split('T')[0];

  const [counts, setCounts] = useState<BookingCounts>({ adult: 2, child: 0, infant: 0, hours: 1 });
  const [bookDate, setBookDate] = useState(today);
  const [manualSelectedOptionIdx, setManualSelectedOptionIdx] = useState<number | null>(null);
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<string | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [bookingAnswers, setBookingAnswers] = useState<Record<string, string>>({});

  // Dropdown pill state
  const [guestsOpen, setGuestsOpenRaw] = useState(false);
  const [dateOpen, setDateOpenRaw] = useState(false);
  const [langOpen, setLangOpenRaw] = useState(false);
  const [guestsPos, setGuestsPos] = useState<React.CSSProperties>({});
  const [datePos, setDatePos] = useState<React.CSSProperties>({});
  const [langPos, setLangPos] = useState<React.CSSProperties>({});
  const guestsPillRef = useRef<HTMLButtonElement>(null);
  const datePillRef = useRef<HTMLButtonElement>(null);
  const langPillRef = useRef<HTMLButtonElement>(null);

  const defaultOptionIdx = useMemo(() => {
    if (!vm || vm.options.length === 0) return 0;
    const defaultIdx = vm.options.findIndex((o) => o.isDefault);
    if (defaultIdx >= 0) return defaultIdx;
    const popularIdx = vm.options.findIndex((o) => o.isPopular);
    return popularIdx >= 0 ? popularIdx : 0;
  }, [vm]);

  const selectedOptionIdx = useMemo(() => {
    if (!vm || vm.options.length === 0) return 0;
    if (
      manualSelectedOptionIdx !== null &&
      manualSelectedOptionIdx >= 0 &&
      manualSelectedOptionIdx < vm.options.length
    ) {
      return manualSelectedOptionIdx;
    }
    return defaultOptionIdx;
  }, [vm, manualSelectedOptionIdx, defaultOptionIdx]);

  const setSelectedOptionIdx = useCallback((idx: number) => {
    setManualSelectedOptionIdx(idx);
  }, []);

  const activeOption = useMemo(() => {
    if (!vm || vm.options.length === 0) return null;
    return vm.options[selectedOptionIdx] ?? null;
  }, [vm, selectedOptionIdx]);

  const timeSlots = useMemo(() => {
    if (activeOption?.timeSlots?.length) return activeOption.timeSlots;
    if (vm?.schedule?.slots?.length) return vm.schedule.slots;
    return [];
  }, [activeOption, vm]);

  const availableLanguages = useMemo(() => {
    if (activeOption?.languages?.length) return activeOption.languages;
    if (vm?.guideInfo?.supportedLangs?.length)
      return vm.guideInfo.supportedLangs.map((l) => l.language);
    return [];
  }, [activeOption, vm]);

  const updateCount = useCallback((type: string, inc: boolean) => {
    setCounts((prev) => {
      const val = prev[type as keyof BookingCounts];
      if (inc) return { ...prev, [type]: val + 1 };
      if (type === 'adult' && val <= 1) return prev;
      if (type === 'hours' && val <= 1) return prev;
      if (val <= 0) return prev;
      return { ...prev, [type]: val - 1 };
    });
  }, []);

  // Price calculation
  const { totalPrice, addonsTotal } = useMemo(() => {
    if (!vm) return { totalPrice: 0, addonsTotal: 0 };

    let addonsSum = 0;
    vm.addons.forEach((addon: PdpAddon) => {
      if (selectedAddons.includes(addon.id)) {
        addonsSum += addon.perPerson ? addon.price * counts.adult : addon.price;
      }
    });

    let total = 0;
    const raw = vm._raw;

    if (vm.pricing.pricingType === 'PER_HOUR') {
      const baseP = activeOption?.price || raw?.basePrice || 0;
      const disc = activeOption ? 0 : raw?.basePriceDiscount || 0;
      total = counts.hours * Math.max(0, baseP * (1 - disc / 100)) + addonsSum;
    } else {
      const adP = activeOption?.price || raw?.adultPrice || raw?.price || 0;
      const adDisc = activeOption ? 0 : raw?.adultDiscount || 0;
      const chP = activeOption?.childPrice || raw?.childPrice || 0;
      const chDisc = activeOption ? 0 : raw?.childDiscount || 0;
      const inP = raw?.infantPrice || 0;
      const inDisc = raw?.infantDiscount || 0;
      total =
        counts.adult * Math.max(0, adP * (1 - adDisc / 100)) +
        counts.child * Math.max(0, chP * (1 - chDisc / 100)) +
        counts.infant * Math.max(0, inP * (1 - inDisc / 100)) +
        addonsSum;
    }

    return { totalPrice: total, addonsTotal: addonsSum };
  }, [vm, counts, selectedAddons, activeOption]);

  // Dropdown helpers with auto-position
  const setGuestsOpen = useCallback((v: boolean) => {
    if (v) setGuestsPos(snapshotPopupPos(guestsPillRef));
    setGuestsOpenRaw(v);
  }, []);
  const setDateOpen = useCallback((v: boolean) => {
    if (v) setDatePos(snapshotPopupPos(datePillRef));
    setDateOpenRaw(v);
  }, []);
  const setLangOpen = useCallback((v: boolean) => {
    if (v) setLangPos(snapshotPopupPos(langPillRef));
    setLangOpenRaw(v);
  }, []);

  const closeAllDropdowns = useCallback(() => {
    setGuestsOpenRaw(false);
    setDateOpenRaw(false);
    setLangOpenRaw(false);
  }, []);

  // Close dropdowns on resize/scroll/escape
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAllDropdowns();
    };
    window.addEventListener('keydown', onEsc);
    window.addEventListener('resize', closeAllDropdowns);
    window.addEventListener('scroll', closeAllDropdowns, { passive: true });
    return () => {
      window.removeEventListener('keydown', onEsc);
      window.removeEventListener('resize', closeAllDropdowns);
      window.removeEventListener('scroll', closeAllDropdowns);
    };
  }, [closeAllDropdowns]);

  return {
    counts,
    updateCount,
    bookDate,
    setBookDate,
    selectedOptionIdx,
    setSelectedOptionIdx,
    activeOption,
    availabilityChecked,
    setAvailabilityChecked,
    selectedTime,
    setSelectedTime,
    selectedLang,
    setSelectedLang,
    selectedAddons,
    setSelectedAddons,
    bookingAnswers,
    setBookingAnswers,
    timeSlots,
    availableLanguages,
    totalPrice,
    addonsTotal,
    guestsOpen,
    dateOpen,
    langOpen,
    guestsPos,
    datePos,
    langPos,
    guestsPillRef,
    datePillRef,
    langPillRef,
    setGuestsOpen,
    setDateOpen,
    setLangOpen,
    setGuestsPos,
    setDatePos,
    setLangPos,
    closeAllDropdowns,
  };
}
