'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { wishlistApi } from '@/lib/api-client';
import { useAuth } from './AuthContext';

/* eslint-disable @typescript-eslint/no-explicit-any */

const CART_KEY = 'sealand_cart';

interface CartContextType {
  cart: any[];
  wishlist: string[];
  addToCart: (item: any) => void;
  removeFromCart: (cartId: number) => void;
  clearCart: () => void;
  toggleWishlist: (tourId: string) => Promise<boolean>;
  isInWishlist: (tourId: string) => boolean;
  cartCount: number;
}

const CartContext = createContext<CartContextType | null>(null);

function loadCart(): any[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch { return []; }
}

function saveCart(cart: any[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Load cart from localStorage
  useEffect(() => {
    setCart(loadCart());
  }, []);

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
    setCart(prev => {
      const newCart = [...prev, { ...item, cartId: Date.now() }];
      saveCart(newCart);
      return newCart;
    });
  }, []);

  const removeFromCart = useCallback((cartId: number) => {
    setCart(prev => {
      const newCart = prev.filter(i => i.cartId !== cartId);
      saveCart(newCart);
      return newCart;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    saveCart([]);
  }, []);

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
