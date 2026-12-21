"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { AddToCartButton } from "@/components/product-actions";
import { useStorefront } from "@/components/storefront-state";
import { formatPrice } from "@/lib/store-format";

export function WishlistView() {
  const { wishlist, hydrated, toggleWishlist } = useStorefront();
  if (!hydrated) return <p className="rounded-2xl bg-[#f1e8dd] p-8 text-center text-sm">Loading your wishlist…</p>;
  if (!wishlist.length) return <div className="rounded-2xl bg-[#f1e8dd] p-8 text-center"><h2 className="font-serif text-2xl">Your wishlist is empty</h2><p className="mt-2 text-sm text-[#25221f]/60">Save products you love and find them here later.</p><Link href="/shop" className="mt-5 inline-block rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase text-white">Explore products</Link></div>;
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{wishlist.map((product) => <article key={product.id} className="overflow-hidden rounded-[18px] border border-[#d9a441]/25 bg-white/70">
    <Link href={`/product/${product.slug}`} className="relative block aspect-square bg-[#f1e8dd]">{product.image && <Image src={product.image} alt={product.name} fill unoptimized sizes="(max-width:768px) 50vw, 25vw" className="object-cover"/>}</Link>
    <div className="p-3 md:p-4"><div className="flex items-start justify-between gap-2"><Link href={`/product/${product.slug}`} className="font-serif leading-5">{product.name}</Link><button type="button" aria-label={`Remove ${product.name} from wishlist`} onClick={() => toggleWishlist(product)} className="text-[#8b1738]"><X className="h-4 w-4"/></button></div><p className="mt-2 text-sm font-bold">{formatPrice(product.price)}</p><AddToCartButton product={product} className="mt-3 w-full px-3 py-2 text-[10px]"/></div>
  </article>)}</div>;
}
