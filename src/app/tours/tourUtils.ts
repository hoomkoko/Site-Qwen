export type ToursPageFilters = {
  searchQuery: string;
  selectedCategories: string[];
  selectedLocations: string[];
  selectedDurations: string[];
  maxPrice: number;
  sortBy: string;
};

export const DEFAULT_MAX_PRICE = 500;

type PluralRule = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

type LocalizedForms = Partial<Record<PluralRule, string>> & {
  other: string;
};

const LOCALE_BY_LANGUAGE: Record<string, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  ru: 'ru-RU',
  es: 'es-ES',
  fr: 'fr-FR',
};

const TOUR_COPY: Record<
  string,
  {
    newLabel: string;
    freshlyAdded: string;
    review: LocalizedForms;
    hour: LocalizedForms;
    minute: LocalizedForms;
  }
> = {
  en: {
    newLabel: 'New',
    freshlyAdded: 'Freshly added to the catalog',
    review: { one: 'review', other: 'reviews' },
    hour: { one: 'hour', other: 'hours' },
    minute: { one: 'minute', other: 'minutes' },
  },
  tr: {
    newLabel: 'Yeni',
    freshlyAdded: 'Kataloğa yeni eklendi',
    review: { other: 'değerlendirme' },
    hour: { other: 'saat' },
    minute: { other: 'dakika' },
  },
  ru: {
    newLabel: 'Новинка',
    freshlyAdded: 'Недавно добавлено в каталог',
    review: { one: 'отзыв', few: 'отзыва', many: 'отзывов', other: 'отзыва' },
    hour: { one: 'час', few: 'часа', many: 'часов', other: 'часа' },
    minute: { one: 'минута', few: 'минуты', many: 'минут', other: 'минуты' },
  },
  es: {
    newLabel: 'Nuevo',
    freshlyAdded: 'Recién añadido al catálogo',
    review: { one: 'reseña', other: 'reseñas' },
    hour: { one: 'hora', other: 'horas' },
    minute: { one: 'minuto', other: 'minutos' },
  },
  fr: {
    newLabel: 'Nouveau',
    freshlyAdded: 'Nouvel ajout au catalogue',
    review: { one: 'avis', other: 'avis' },
    hour: { one: 'heure', other: 'heures' },
    minute: { one: 'minute', other: 'minutes' },
  },
};

export function getIntlLocale(lang = 'en') {
  const normalized = lang.trim().toLowerCase();

  if (!normalized) return 'en-US';
  if (normalized.includes('-')) return normalized;

  return LOCALE_BY_LANGUAGE[normalized] || 'en-US';
}

function getTourCopy(lang = 'en') {
  const normalized = lang.trim().toLowerCase().split('-')[0];
  return TOUR_COPY[normalized] || TOUR_COPY.en;
}

function getPluralizedLabel(forms: LocalizedForms, value: number, locale: string) {
  const pluralRule = new Intl.PluralRules(locale).select(value) as PluralRule;
  return forms[pluralRule] || forms.other;
}

export function formatLocalizedNumber(
  value: number,
  lang = 'en',
  options?: Intl.NumberFormatOptions
) {
  return new Intl.NumberFormat(getIntlLocale(lang), options).format(value);
}

export function normalizeEllipsis(value: string) {
  return value.replace(/\.\.\./g, '…');
}

export function getListingNewLabel(lang = 'en') {
  return getTourCopy(lang).newLabel;
}

export function formatTourDuration(
  durationHours: number | null | undefined,
  durationText: string | null | undefined,
  lang = 'en'
) {
  if (durationHours === null || durationHours === undefined) {
    return durationText || null;
  }

  const locale = getIntlLocale(lang);
  const copy = getTourCopy(lang);

  if (durationHours < 1) {
    const minutes = Math.max(1, Math.round(durationHours * 60));

    return `${formatLocalizedNumber(minutes, lang)} ${getPluralizedLabel(copy.minute, minutes, locale)}`;
  }

  const hasDecimalDuration = !Number.isInteger(durationHours);
  const formattedValue = formatLocalizedNumber(durationHours, lang, {
    minimumFractionDigits: hasDecimalDuration ? 1 : 0,
    maximumFractionDigits: hasDecimalDuration ? 1 : 0,
  });

  return `${formattedValue} ${getPluralizedLabel(copy.hour, durationHours, locale)}`;
}

export function formatTourReviewSummary(reviewCount: number, lang = 'en') {
  const copy = getTourCopy(lang);

  if (reviewCount <= 0) {
    return copy.freshlyAdded;
  }

  const locale = getIntlLocale(lang);

  return `${formatLocalizedNumber(reviewCount, lang)} ${getPluralizedLabel(copy.review, reviewCount, locale)}`;
}

export function getEmbedUrl(url: string) {
  if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
  if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
  return url;
}

export function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
}

export function buildQueryString(filters: ToursPageFilters, maxAvailablePrice: number) {
  const params = new URLSearchParams();

  if (filters.searchQuery.trim()) params.set('q', filters.searchQuery.trim());
  if (filters.selectedCategories.length > 0)
    params.set('category', filters.selectedCategories.join(','));
  if (filters.selectedLocations.length > 0)
    params.set('location', filters.selectedLocations.join(','));
  if (filters.selectedDurations.length > 0)
    params.set('duration', filters.selectedDurations.join(','));
  if (filters.maxPrice < maxAvailablePrice) params.set('maxPrice', String(filters.maxPrice));
  if (filters.sortBy !== 'recommended') params.set('sort', filters.sortBy);

  return params.toString();
}
