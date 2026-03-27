'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { wishlistApi, cartApi } from '@/lib/api-client';
import { useAuth } from './AuthContext';

/* eslint-disable @typescript-eslint/no-explicit-any */

const CART_KEY = 'sealand_cart';

interface CartContextType {
  cart: any[];
  wishlist: string[];
  addToCart: (item: any) => void;
  removeFromCart: (cartId: string | number) => void;
  clearCart: () => void;
  toggleWishlist: (tourId: string) => Promise<boolean>;
  isInWishlist: (tourId: string) => boolean;
  cartCount: number;
}

const CartContext = createContext<CartContextType | null>(null);

function loadLocalCart(): any[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch { return []; }
}

function saveLocalCart(cart: any[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const prevUserRef = useRef<any>(null);

  // Load cart: from DB if logged in, localStorage if not
  useEffect(() => {
    if (user) {
      const localItems = loadLocalCart();
      cartApi.list()
        .then(async (res: any) => {
          let dbItems: any[] = res.items || [];
          // Merge localStorage items into DB on login
          if (localItems.length > 0) {
            const existingByTourId = new Map(dbItems.map((i: any) => [i.tourId, i]));
            for (const local of localItems) {
              const existing = existingByTourId.get(local.tourId);
              if (existing) {
                // Update existing item with merged quantities
                try {
                  const updated = await cartApi.update(existing.id, {
                    adultCount: (existing.adultCount || 0) + (local.adultCount || 1),
                    childCount: (existing.childCount || 0) + (local.childCount || 0),
                  });
                  const idx = dbItems.findIndex((i: any) => i.id === existing.id);
                  if (idx >= 0) dbItems[idx] = updated.item || updated;
                } catch { /* ignore errors */ }
              } else {
                try {
                  const created = await cartApi.add({
                    tourId: local.tourId,
                    adultCount: local.adultCount || 1,
                    childCount: local.childCount || 0,
                    date: local.date,
                  });
                  dbItems.push(created.item);
                } catch { /* ignore duplicates */ }
              }
            }
            saveLocalCart([]);
          }
          setCart(dbItems.map((i: any) => ({
            ...i,
            cartId: i.id,
            title: i.tour?.title,
            image: i.tour?.mainImage,
            price: i.tour?.price,
            slug: i.tour?.slug,
          })));
        })
        .catch(() => setCart(loadLocalCart()));
    } else {
      // User logged out — clear DB cart reference, use localStorage
      if (prevUserRef.current) {
        setCart(loadLocalCart());
      } else {
        setCart(loadLocalCart());
      }
    }
    prevUserRef.current = user;
  }, [user]);

  // Load wishlist from API when user logs in
  useEffect(() => {
    if (!user) {
      setWishlist([]);
      return;
    }
    wishlistApi.list()
      .then((items: any[]) => setWishlist(items.map((w: any) => w.tourId || w.tour?.id)))
      .catch(() => setWishlist([]));
  }, [user]);

  const addToCart = useCallback((item: any) => {
    if (user) {
      cartApi.add({
        tourId: item.tourId,
        adultCount: item.adultCount || 1,
        childCount: item.childCount || 0,
        date: item.date,
      }).then((res: any) => {
        const created = res.item;
        setCart(prev => [...prev, {
          ...created,
          cartId: created.id,
          title: created.tour?.title,
          image: created.tour?.mainImage,
          price: created.tour?.price,
          slug: created.tour?.slug,
        }]);
      }).catch(() => {});
    } else {
      setCart(prev => {
        const newCart = [...prev, { ...item, cartId: String(Date.now()) }];
        saveLocalCart(newCart);
        return newCart;
      });
    }
  }, [user]);

  const removeFromCart = useCallback((cartId: string | number) => {
    if (user) {
      cartApi.remove(String(cartId)).then(() => {
        setCart(prev => prev.filter(i => i.cartId !== cartId && i.id !== cartId));
      }).catch(() => {});
    } else {
      setCart(prev => {
        const newCart = prev.filter(i => i.cartId !== cartId);
        saveLocalCart(newCart);
        return newCart;
      });
    }
  }, [user]);

  const clearCart = useCallback(() => {
    if (user) {
      cartApi.clear().then(() => {
        setCart([]);
      }).catch(() => {});
    } else {
      setCart([]);
      saveLocalCart([]);
    }
  }, [user]);

  const toggleWishlist = useCallback(async (tourId: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const result = await wishlistApi.toggle(tourId);
      setWishlist(prev =>
        result.added ? [...prev, tourId] : prev.filter(id => id !== tourId)
      );
      return result.added;
    } catch {
      return false;
    }
  }, [user]);

  const isInWishlist = useCallback((tourId: string) => {
    return wishlist.includes(tourId);
  }, [wishlist]);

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
