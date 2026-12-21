"use client";

import { Heart, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { StoreProduct, useStorefront } from "@/components/storefront-state";

export function WishlistButton({ product, className = "" }: { product: StoreProduct; className?: string }) {
  const { wishlist, hydrated, toggleWishlist } = useStorefront();
  const saved = hydrated && wishlist.some((item) => item.id === product.id);
  return <button type="button" aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`} aria-pressed={saved} disabled={!hydrated} onClick={() => toggleWishlist(product)} className={className}>
    <Heart className={`h-4 w-4 ${saved ? "fill-[#8b1738] text-[#8b1738]" : ""}`} />
  </button>;
}

export function AddToCartButton({ product, className = "", iconOnly = false }: { product: StoreProduct; className?: string; iconOnly?: boolean }) {
  const { addToCart, hydrated } = useStorefront();
  const [added, setAdded] = useState(false);
  const unavailable = product.stock < 1;
  const label = unavailable ? "Out of stock" : added ? "Added to bag" : "Add to bag";
  return <button type="button" aria-label={iconOnly ? label : undefined} disabled={unavailable || !hydrated} onClick={() => {
    addToCart(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }} className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white disabled:cursor-not-allowed disabled:opacity-45 ${className}`}>
    <ShoppingBag className="h-4 w-4" />{iconOnly ? <span className="sr-only">{label}</span> : label}
  </button>;
}

export function ProductFavorite({ product, className = "" }: { product: StoreProduct; className?: string }) {
  return <WishlistButton product={product} className={`grid h-9 w-9 place-items-center rounded-full bg-white/90 ${className}`} />;
}
