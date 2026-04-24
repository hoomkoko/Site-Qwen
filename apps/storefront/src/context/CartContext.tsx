'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { wishlistApi, cartApi, ApiCartItem, ApiWishlistItem } from '@/lib/api-client';
import { useAuth } from './AuthContext';
import { CheckoutCartItem, CheckoutCartItemInput, normalizeCheckoutCartItem } from '@/lib/checkout';
import { calculateCheckoutItemSubtotal } from '@/lib/pricing';
import { toast } from '@/components/Toast';

const CART_KEY = 'sealand_cart';

interface CartContextType {
  cart: CheckoutCartItem[];
  wishlist: string[];
  addToCart: (item: CheckoutCartItemInput) => Promise<boolean>;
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

function mapDbCartItem(item: ApiCartItem): CheckoutCartItem {
  const tour = item.tour ?? {
    id: item.tourId,
    title: '',
    price: 0,
    pricingType: 'PER_PERSON',
    adultPrice: null,
    childPrice: null,
  };
  const pricingType =
    item.option?.pricingType ??
    item.bookingAnswers?.__pricingType__ ??
    tour.pricingType ??
    'PER_PERSON';
  const hours = Number(item.bookingAnswers?.__hours__ ?? 0) || 0;
  const pricingTour = {
    price: Number(tour.price ?? 0),
    pricingType: tour.pricingType ?? null,
    adultPrice: tour.adultPrice ?? null,
    adultDiscount: tour.adultDiscount ?? null,
    childPrice: tour.childPrice ?? null,
    childDiscount: tour.childDiscount ?? null,
    infantPrice: tour.infantPrice ?? null,
    infantDiscount: tour.infantDiscount ?? null,
    basePriceDiscount: tour.basePriceDiscount ?? null,
  };
  const total = calculateCheckoutItemSubtotal(pricingTour, {
    adultCount: Number(item.adultCount || 1),
    childCount: Number(item.childCount || 0),
    infantCount: Number(item.infantCount || 0),
    hours,
    pricingType,
    option: item.option ?? null,
    bookingAnswers: item.bookingAnswers ?? {},
  });

  return normalizeCheckoutCartItem(
    {
      id: item.id,
      cartId: item.id,
      tourId: item.tourId ?? tour.id,
      title: tour.title ?? '',
      image: tour.mainImage ?? '',
      slug: typeof tour.slug === 'string' ? tour.slug : undefined,
      price: Number(item.option?.price ?? pricingTour.price),
      total,
      date: item.date ?? '',
      time: item.time ?? undefined,
      language: item.language ?? undefined,
      option: item.option ?? undefined,
      addons: item.addons ?? [],
      bookingAnswers: item.bookingAnswers ?? {},
      pricingType,
      hours,
      adultCount: Number(item.adultCount || 1),
      childCount: Number(item.childCount || 0),
      infantCount: Number(item.infantCount || 0),
    },
    item.id
  );
}

function extractWishlistItems(
  input: ApiWishlistItem[] | { wishlist: ApiWishlistItem[] }
): ApiWishlistItem[] {
  return Array.isArray(input) ? input : input.wishlist || [];
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CheckoutCartItem[]>(() => loadLocalCart());
  const [wishlist, setWishlist] = useState<string[]>([]);
  const prevUserRef = useRef<unknown>(null);

  useEffect(() => {
    if (!user) {
      queueMicrotask(() => {
        setCart(loadLocalCart());
      });
      prevUserRef.current = user;
      return;
    }

    const localItems = loadLocalCart();
    cartApi
      .list()
      .then(async (res) => {
        let dbItems: ApiCartItem[] = res.items || [];
        if (localItems.length > 0) {
          try {
            const mergeResult = await cartApi.merge(
              localItems.map((local) => ({
                tourId: local.tourId,
                adultCount: local.adultCount,
                childCount: local.childCount,
                infantCount: local.infantCount,
                date: local.date || undefined,
                time: local.time || undefined,
                language: local.language || undefined,
                option: local.option ?? null,
                addons: local.addons,
                bookingAnswers: local.bookingAnswers,
                pricingType: local.pricingType,
                hours: local.hours,
              }))
            );
            dbItems = mergeResult.items || dbItems;
          } catch {
            // Merge failed; fall back to server cart as-is
          }
          saveLocalCart([]);
        }

        setCart(dbItems.map(mapDbCartItem));
      })
      .catch(() => {
        setCart(loadLocalCart());
      });

    prevUserRef.current = user;
  }, [user]);

  useEffect(() => {
    if (!user) {
      queueMicrotask(() => {
        setWishlist([]);
      });
      return;
    }
    wishlistApi
      .list()
      .then((items) => {
        const normalized = extractWishlistItems(items);
        setWishlist(normalized.map((item) => item.tourId || item.tour?.id || '').filter(Boolean));
      })
      .catch(() => setWishlist([]));
  }, [user]);

  const addToCart = useCallback(
    async (item: CheckoutCartItemInput): Promise<boolean> => {
      const normalized = normalizeCheckoutCartItem(item);
      if (user) {
        try {
          const res = await cartApi.add({
            tourId: normalized.tourId,
            adultCount: normalized.adultCount,
            childCount: normalized.childCount,
            infantCount: normalized.infantCount,
            hours: normalized.hours,
            pricingType: normalized.pricingType,
            date: normalized.date,
            time: normalized.time,
            language: normalized.language,
            option: normalized.option ?? null,
            addons: normalized.addons,
            bookingAnswers: normalized.bookingAnswers,
          });
          if (!res.item) return false;
          setCart((prev) => [...prev, mapDbCartItem(res.item)]);
          return true;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Sepete eklenemedi';
          toast(msg, 'error');
          return false;
        }
      } else {
        setCart((prev) => {
          const newCart = [...prev, normalized];
          saveLocalCart(newCart);
          return newCart;
        });
        return true;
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

  const toggleWishlist = useCallback(
    async (tourId: string): Promise<boolean> => {
      if (!user) return false;
      try {
        const result = await wishlistApi.toggle(tourId);
        setWishlist((prev) =>
          result.added ? [...prev, tourId] : prev.filter((id) => id !== tourId)
        );
        return result.added;
      } catch {
        return false;
      }
    },
    [user]
  );

  const isInWishlist = useCallback((tourId: string) => wishlist.includes(tourId), [wishlist]);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        addToCart,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isInWishlist,
        cartCount: cart.length,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
