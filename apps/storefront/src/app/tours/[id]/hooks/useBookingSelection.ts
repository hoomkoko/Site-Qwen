import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import React from 'react';
import type {
  TourPdpViewModel,
  PdpAddon,
  TourOptionViewModel,
  PdpBlackoutDate,
} from '../lib/pdp-view-model';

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

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function addDays(dateKey: string, days: number) {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function maxDateKey(...values: Array<string | null | undefined>) {
  return (
    values
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? localDateKey()
  );
}

function isBlackoutDate(dateKey: string, blackoutDates: PdpBlackoutDate[]) {
  return blackoutDates.some((blackout) => {
    const endDate = blackout.endDate || blackout.startDate;
    return dateKey >= blackout.startDate && dateKey <= endDate;
  });
}

function isBookableDate(params: {
  dateKey: string;
  minDate: string;
  maxDate: string | null;
  availableDays: number[];
  blackoutDates: PdpBlackoutDate[];
}) {
  if (params.dateKey < params.minDate) return false;
  if (params.maxDate && params.dateKey > params.maxDate) return false;
  if (isBlackoutDate(params.dateKey, params.blackoutDates)) return false;
  if (!params.availableDays.length) return true;
  return params.availableDays.includes(parseDateKey(params.dateKey).getDay());
}

function firstBookableDate(params: {
  preferredDate: string;
  minDate: string;
  maxDate: string | null;
  availableDays: number[];
  blackoutDates: PdpBlackoutDate[];
}) {
  const start = maxDateKey(params.preferredDate, params.minDate);
  for (let offset = 0; offset < 730; offset += 1) {
    const candidate = addDays(start, offset);
    if (
      isBookableDate({
        dateKey: candidate,
        minDate: params.minDate,
        maxDate: params.maxDate,
        availableDays: params.availableDays,
        blackoutDates: params.blackoutDates,
      })
    ) {
      return candidate;
    }
  }
  return start;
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
  dateMin: string;
  dateMax: string | null;
  dateAvailableDays: number[];
  dateBlackouts: PdpBlackoutDate[];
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
  const today = localDateKey();

  const [counts, setCounts] = useState<BookingCounts>({ adult: 2, child: 0, infant: 0, hours: 1 });
  const [bookDate, setBookDate] = useState(today);
  const [selectedOptionIdxOverride, setSelectedOptionIdxOverride] = useState<number | null>(null);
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
    if (!vm || vm.options.length === 0) {
      return 0;
    }

    const defaultIdx = vm.options.findIndex((option) => option.isDefault);
    const popularIdx = vm.options.findIndex((option) => option.isPopular);

    return defaultIdx >= 0 ? defaultIdx : popularIdx >= 0 ? popularIdx : 0;
  }, [vm]);

  const selectedOptionIdx = useMemo(() => {
    if (!vm || vm.options.length === 0) {
      return 0;
    }

    if (
      typeof selectedOptionIdxOverride === 'number' &&
      selectedOptionIdxOverride >= 0 &&
      selectedOptionIdxOverride < vm.options.length
    ) {
      return selectedOptionIdxOverride;
    }

    return defaultOptionIdx;
  }, [defaultOptionIdx, selectedOptionIdxOverride, vm]);

  const setSelectedOptionIdx = useCallback((idx: number) => {
    setSelectedOptionIdxOverride(idx);
  }, []);

  const activeOption = useMemo(() => {
    if (!vm || vm.options.length === 0) return null;
    return vm.options[selectedOptionIdx] ?? null;
  }, [vm, selectedOptionIdx]);

  const timeSlots = activeOption?.timeSlots?.length
    ? activeOption.timeSlots
    : (vm?.schedule?.slots ?? []);

  const availableLanguages = activeOption?.languages?.length
    ? activeOption.languages
    : (vm?.guideInfo?.supportedLangs?.map((language) => language.language) ?? []);

  const dateMin = maxDateKey(today, activeOption?.availableFrom, vm?.schedule.availableFrom);
  const dateMax = activeOption?.availableUntil ?? vm?.schedule.availableUntil ?? null;
  const dateAvailableDays = useMemo(
    () =>
      activeOption?.availableDays?.length
        ? activeOption.availableDays
        : (vm?.schedule.availableDays ?? []),
    [activeOption, vm]
  );
  const dateBlackouts = useMemo(
    () =>
      activeOption?.blackoutDates?.length
        ? activeOption.blackoutDates
        : (vm?.schedule.blackoutDates ?? []),
    [activeOption, vm]
  );
  const resolvedBookDate = useMemo(
    () =>
      firstBookableDate({
        preferredDate: bookDate,
        minDate: dateMin,
        maxDate: dateMax,
        availableDays: dateAvailableDays,
        blackoutDates: dateBlackouts,
      }),
    [bookDate, dateMin, dateMax, dateAvailableDays, dateBlackouts]
  );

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
    const activeAddons = activeOption?.addons?.length ? activeOption.addons : vm.addons;
    activeAddons.forEach((addon: PdpAddon) => {
      if (selectedAddons.includes(addon.id)) {
        addonsSum += addon.perPerson ? addon.price * counts.adult : addon.price;
      }
    });

    let total = 0;
    const pricingType = activeOption?.pricingType || vm.pricing.pricingType;

    if (pricingType === 'PER_HOUR') {
      const baseP = activeOption?.price || vm.pricing.basePrice || 0;
      const disc =
        activeOption?.discountPct || (!activeOption ? vm.pricing.basePriceDiscount : 0) || 0;
      total = counts.hours * Math.max(0, baseP * (1 - disc / 100)) + addonsSum;
    } else if (pricingType === 'PER_GROUP') {
      const baseP = activeOption?.price || vm.pricing.basePrice || vm.pricing.adultPrice || 0;
      const disc =
        activeOption?.discountPct || (!activeOption ? vm.pricing.basePriceDiscount : 0) || 0;
      total = Math.max(0, baseP * (1 - disc / 100)) + addonsSum;
    } else {
      const adP = activeOption?.price || vm.pricing.adultPrice || 0;
      const adDisc =
        activeOption?.discountPct || (!activeOption ? vm.pricing.adultDiscount : 0) || 0;
      const chP = activeOption?.childPrice || vm.pricing.childPrice || 0;
      const chDisc =
        activeOption?.discountPct || (!activeOption ? vm.pricing.childDiscount : 0) || 0;
      const inP = activeOption?.infantPrice ?? vm.pricing.infantPrice ?? 0;
      const inDisc =
        activeOption?.discountPct || (!activeOption ? vm.pricing.infantDiscount : 0) || 0;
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
    bookDate: resolvedBookDate,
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
    dateMin,
    dateMax,
    dateAvailableDays,
    dateBlackouts,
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
