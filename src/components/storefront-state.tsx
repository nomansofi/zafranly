"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  stock: number;
};

export type CartLine = StoreProduct & { quantity: number };

type StorefrontState = {
  cart: CartLine[];
  wishlist: StoreProduct[];
  hydrated: boolean;
  addToCart: (product: StoreProduct, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  toggleWishlist: (product: StoreProduct) => void;
  clearCart: () => void;
};

const StorefrontContext = createContext<StorefrontState | null>(null);
const CART_KEY = "zafranly_cart";
const WISHLIST_KEY = "zafranly_wishlist";

function readStorage<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
}

export function StorefrontProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<StoreProduct[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setCart(readStorage<CartLine>(CART_KEY));
      setWishlist(readStorage<StoreProduct>(WISHLIST_KEY));
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  const addToCart = useCallback((product: StoreProduct, quantity = 1) => {
    setCart((items) => {
      const current = items.find((item) => item.id === product.id);
      const nextQuantity = Math.min(product.stock, (current?.quantity || 0) + quantity);
      if (nextQuantity < 1) return items;
      return current
        ? items.map((item) => item.id === product.id ? { ...product, quantity: nextQuantity } : item)
        : [...items, { ...product, quantity: Math.min(product.stock, quantity) }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setCart((items) => items.map((item) => item.id === productId
      ? { ...item, quantity: Math.max(1, Math.min(item.stock, Math.floor(quantity) || 1)) }
      : item));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((items) => items.filter((item) => item.id !== productId));
  }, []);

  const toggleWishlist = useCallback((product: StoreProduct) => {
    setWishlist((items) => items.some((item) => item.id === product.id)
      ? items.filter((item) => item.id !== product.id)
      : [...items, product]);
  }, []);

  const clearCart = useCallback(() => setCart([]), []);
  const value = useMemo(() => ({ cart, wishlist, hydrated, addToCart, setQuantity, removeFromCart, toggleWishlist, clearCart }), [cart, wishlist, hydrated, addToCart, setQuantity, removeFromCart, toggleWishlist, clearCart]);

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefront() {
  const context = useContext(StorefrontContext);
  if (!context) throw new Error("useStorefront must be used within StorefrontProvider.");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return { ...context, hydrated: mounted && context.hydrated };
}
