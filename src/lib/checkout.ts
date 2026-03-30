export type CheckoutOption =
  | {
      id?: string;
      label: string;
    }
  | undefined;

export interface CheckoutCartItemInput {
  id?: string | number;
  cartId?: string | number;
  tourId?: string | number;
  title?: string;
  image?: string;
  slug?: string;
  price?: number;
  total?: number;
  date?: string | null;
  time?: string | null;
  language?: string | null;
  option?: { id?: string; label?: string } | string | null;
  addons?: string[] | null;
  bookingAnswers?: Record<string, string> | null;
  packageDiscount?: number;
  pricingType?: string;
  hours?: number;
  adults?: number;
  adultCount?: number;
  children?: number;
  childCount?: number;
  infants?: number;
  infantCount?: number;
}

export interface CheckoutCartItem {
  id: string;
  cartId: string;
  tourId: string;
  title: string;
  image: string;
  slug?: string;
  price: number;
  total: number;
  date: string;
  time?: string;
  language?: string;
  option?: CheckoutOption;
  addons: string[];
  bookingAnswers: Record<string, string>;
  adultCount: number;
  childCount: number;
  infantCount: number;
  adults: number;
  children: number;
  infants: number;
}

export interface CheckoutContactInput {
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
}

export function normalizeCheckoutOption(
  option?: CheckoutCartItemInput["option"]
): CheckoutOption {
  if (!option) return undefined;
  if (typeof option === "string") {
    const label = option.trim();
    return label ? { label } : undefined;
  }

  const label = option.label?.trim();
  if (!label) return undefined;

  return {
    id: option.id?.trim() || undefined,
    label,
  };
}

export function normalizeCheckoutCartItem(
  item: CheckoutCartItemInput,
  fallbackId?: string
): CheckoutCartItem {
  const cartId = String(item.cartId ?? item.id ?? fallbackId ?? Date.now());
  const tourId = String(item.tourId ?? item.id ?? "");
  const adultCount = Math.max(
    0,
    Number(item.adultCount ?? item.adults ?? 1) || 0
  );
  const childCount = Math.max(
    0,
    Number(item.childCount ?? item.children ?? 0) || 0
  );
  const infantCount = Math.max(
    0,
    Number(item.infantCount ?? item.infants ?? 0) || 0
  );
  const total =
    Number.isFinite(item.total) && typeof item.total === "number"
      ? item.total
      : Number(item.price ?? 0);

  return {
    id: cartId,
    cartId,
    tourId,
    title: item.title ?? "",
    image: item.image ?? "",
    slug: item.slug,
    price: Number(item.price ?? total ?? 0),
    total: Number(total || 0),
    date: item.date ?? "",
    time: item.time ?? undefined,
    language: item.language ?? undefined,
    option: normalizeCheckoutOption(item.option),
    addons: Array.isArray(item.addons) ? item.addons.filter(Boolean) : [],
    bookingAnswers: item.bookingAnswers ?? {},
    adultCount,
    childCount,
    infantCount,
    adults: adultCount,
    children: childCount,
    infants: infantCount,
  };
}

export function getCheckoutItemGuestCount(item: {
  adultCount?: number;
  childCount?: number;
  infantCount?: number;
}): number {
  return (item.adultCount ?? 0) + (item.childCount ?? 0) + (item.infantCount ?? 0);
}
