'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { State } from '@/lib/state';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface CartContextType {
  cart: any[];
  wishlist: number[];
  addToCart: (item: any) => void;
  removeFromCart: (cartId: number) => void;
  toggleWishlist: (tourId: number) => boolean;
  isInWishlist: (tourId: number) => boolean;
  cartCount: number;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);

  useEffect(() => {
    setCart(State.getCart());
    setWishlist(State.getWishlist());

    const cartHandler = (e: Event) => setCart([...(e as CustomEvent).detail]);
    const wishlistHandler = (e: Event) => setWishlist([...(e as CustomEvent).detail]);

    window.addEventListener('cartChange', cartHandler);
    window.addEventListener('wishlistChange', wishlistHandler);
    return () => {
      window.removeEventListener('cartChange', cartHandler);
      window.removeEventListener('wishlistChange', wishlistHandler);
    };
  }, []);

  const addToCart = useCallback((item: any) => {
    State.addToCart(item);
  }, []);

  const removeFromCart = useCallback((cartId: number) => {
    State.removeFromCart(cartId);
  }, []);

  const toggleWishlist = useCallback((tourId: number) => {
    return State.toggleWishlist(tourId);
  }, []);

  const isInWishlist = useCallback((tourId: number) => {
    return wishlist.includes(tourId);
  }, [wishlist]);

  return (
    <CartContext.Provider value={{ cart, wishlist, addToCart, removeFromCart, toggleWishlist, isInWishlist, cartCount: cart.length }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
