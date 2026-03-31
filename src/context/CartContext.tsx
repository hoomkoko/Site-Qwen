'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { wishlistApi, cartApi } from '@/lib/api-client';
import { useAuth } from './AuthContext';
import { CheckoutCartItem, CheckoutCartItemInput, normalizeCheckoutCartItem } from '@/lib/checkout';
import { calculateBookingPrice } from '@/lib/pricing';
import { toast } from '@/components/Toast';

const CART_KEY = 'sealand_cart';

interface CartContextType {
  cart: CheckoutCartItem[];
  wishlist: string[];
  addToCart: (item: CheckoutCartItemInput) => void;
  removeFromCart: (cartId: string | number) => void;
  clearCart: () => void;
  toggleWishlist: (tourId: string) => Promise<boolean>;
  isInWishlist: (tourId: string) => boolean;
  cartCount: number;
}

const CartContext = createContext<CartContextType | null>(null);

function loadLocalCart(): CheckoutCartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]') as CheckoutCartItemInput[];
    return parsed.map((item, index) => normalizeCheckoutCartItem(item, `local-${index}`));
  } catch {
    return [];
  }
}

function saveLocalCart(cart: CheckoutCartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function mapDbCartItem(item: Record<string, unknown>): CheckoutCartItem {
  const tour = (item.tour as Record<string, unknown> | undefined) ?? {};
  return normalizeCheckoutCartItem(
    {
      id: item.id as string,
      cartId: item.id as string,
      tourId: (item.tourId as string) ?? (tour.id as string),
      title: (tour.title as string) ?? '',
      image: (tour.mainImage as string) ?? '',
      slug: tour.slug as string | undefined,
      price: Number((tour.price as number | undefined) ?? 0),
      total: calculateBookingPrice(
        {
          price: Number((tour.price as number | undefined) ?? 0),
          pricingType: (tour.pricingType as string | null | undefined) ?? 'PER_PERSON',
          adultPrice: (tour.adultPrice as number | null | undefined) ?? null,
          childPrice: (tour.childPrice as number | null | undefined) ?? null,
        },
        Number(item.adultCount ?? 1),
        Number(item.childCount ?? 0)
      ),
      date: (item.date as string | null | undefined) ?? '',
      time: (item.time as string | null | undefined) ?? undefined,
      language: (item.language as string | null | undefined) ?? undefined,
      option: (item.option as { id?: string; label?: string } | null | undefined) ?? undefined,
      addons: (item.addons as string[] | null | undefined) ?? [],
      bookingAnswers: (item.bookingAnswers as Record<string, string> | null | undefined) ?? {},
      adultCount: Number(item.adultCount ?? 1),
      childCount: Number(item.childCount ?? 0),
      infantCount: Number(item.infantCount ?? 0),
    },
    String(item.id)
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CheckoutCartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const prevUserRef = useRef<unknown>(null);

  useEffect(() => {
    if (user) {
      const localItems = loadLocalCart();
      cartApi
        .list()
        .then(async (res: { items?: Record<string, unknown>[] }) => {
          let dbItems: Record<string, unknown>[] = res.items || [];
          if (localItems.length > 0) {
            const existingByTourId = new Map(dbItems.map((item) => [String(item.tourId), item]));
            for (const local of localItems) {
              const existing = existingByTourId.get(local.tourId);
              if (existing) {
                try {
                  const updated = await cartApi.update(String(existing.id), {
                    adultCount: local.adultCount,
                    childCount: local.childCount,
                  });
                  const nextItem = (updated as { item?: Record<string, unknown> }).item;
                  const idx = dbItems.findIndex((item) => item.id === existing.id);
                  if (idx >= 0 && nextItem) dbItems[idx] = nextItem;
                } catch {
                  // Ignore merge failures and keep the server cart as source of truth.
                }
              } else {
                try {
                  const created = await cartApi.add({
                    tourId: local.tourId,
                    adultCount: local.adultCount,
                    childCount: local.childCount,
                    infantCount: local.infantCount,
                    date: local.date,
                    time: local.time,
                    language: local.language,
                    option: local.option ?? null,
                    addons: local.addons,
                    bookingAnswers: local.bookingAnswers,
                  });
                  const nextItem = (created as { item?: Record<string, unknown> }).item;
                  if (nextItem) dbItems.push(nextItem);
                } catch {
                  // Ignore duplicates and continue the merge.
                }
              }
            }
            saveLocalCart([]);
          }

          setCart(dbItems.map(mapDbCartItem));
        })
        .catch(() => setCart(loadLocalCart()));
    } else {
      setCart(loadLocalCart());
    }

    prevUserRef.current = user;
  }, [user]);

  useEffect(() => {
    if (!user) {
      setWishlist([]);
      return;
    }
    wishlistApi
      .list()
      .then((items: { tourId?: string; tour?: { id?: string } }[]) =>
        setWishlist(items.map((item) => item.tourId || item.tour?.id || '').filter(Boolean))
      )
      .catch(() => setWishlist([]));
  }, [user]);

  const addToCart = useCallback(
    (item: CheckoutCartItemInput) => {
      const normalized = normalizeCheckoutCartItem(item);
      if (user) {
        cartApi
          .add({
            tourId: normalized.tourId,
            adultCount: normalized.adultCount,
            childCount: normalized.childCount,
            infantCount: normalized.infantCount,
            date: normalized.date,
            time: normalized.time,
            language: normalized.language,
            option: normalized.option ?? null,
            addons: normalized.addons,
            bookingAnswers: normalized.bookingAnswers,
          })
          .then((res: { item?: Record<string, unknown> }) => {
            if (!res.item) return;
            setCart((prev) => [...prev, mapDbCartItem(res.item as Record<string, unknown>)]);
          })
          .catch(() => {
            toast('Sepete eklenemedi', 'error');
          });
      } else {
        setCart((prev) => {
          const newCart = [...prev, normalized];
          saveLocalCart(newCart);
          return newCart;
        });
      }
    },
    [user]
  );

  const removeFromCart = useCallback(
    (cartId: string | number) => {
      if (user) {
        cartApi
          .remove(String(cartId))
          .then(() => {
            setCart((prev) => prev.filter((item) => item.cartId !== String(cartId)));
          })
          .catch(() => {
            toast('Sepetten silinemedi', 'error');
          });
      } else {
        setCart((prev) => {
          const newCart = prev.filter((item) => item.cartId !== String(cartId));
          saveLocalCart(newCart);
          return newCart;
        });
      }
    },
    [user]
  );

  const clearCart = useCallback(() => {
    if (user) {
      cartApi
        .clear()
        .then(() => {
          setCart([]);
        })
        .catch(() => {
          toast('Sepet temizlenemedi', 'error');
        });
    } else {
      setCart([]);
      saveLocalCart([]);
    }
  }, [user]);

  const toggleWishlist = useCallback(async (tourId: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const result = await wishlistApi.toggle(tourId);
      setWishlist((prev) => (result.added ? [...prev, tourId] : prev.filter((id) => id !== tourId)));
      return result.added;
    } catch {
      return false;
    }
  }, [user]);

  const isInWishlist = useCallback((tourId: string) => wishlist.includes(tourId), [wishlist]);

  return (
    <CartContext.Provider value={{ cart, wishlist, addToCart, removeFromCart, clearCart, toggleWishlist, isInWishlist, cartCount: cart.length }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
