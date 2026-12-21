"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/store-format";
import { useStorefront } from "@/components/storefront-state";

export function CartView() {
  const { cart, hydrated, setQuantity, removeFromCart } = useStorefront();
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (!hydrated) return <p className="rounded-2xl bg-[#f1e8dd] p-8 text-center text-sm">Loading your bag…</p>;
  if (!cart.length) return <div className="rounded-[18px] border border-[#d9a441]/30 p-8 text-center"><p className="font-serif text-2xl">Your cart is currently empty</p><p className="mt-2 text-sm text-[#25221f]/60">Add something you love and it will be waiting here.</p><Link href="/shop" className="mt-6 inline-block rounded-full bg-[#8b1738] px-7 py-3 text-xs font-bold uppercase text-white">Explore products</Link></div>;

  return <div className="grid gap-8 md:grid-cols-[1fr_360px]">
    <div className="space-y-4">
      {cart.map((item) => <article key={item.id} className="flex gap-4 rounded-[18px] border border-[#d9a441]/25 bg-white/70 p-4">
        <Link href={`/product/${item.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f1e8dd]">
          {item.image && <Image src={item.image} alt={item.name} fill unoptimized sizes="96px" className="object-cover"/>}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/product/${item.slug}`} className="font-serif text-lg leading-5">{item.name}</Link>
          <p className="mt-2 text-sm font-semibold">{formatPrice(item.price)}</p>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" aria-label={`Decrease ${item.name} quantity`} disabled={item.quantity <= 1} onClick={() => setQuantity(item.id, item.quantity - 1)} className="grid h-8 w-8 place-items-center rounded-full border disabled:opacity-40"><Minus className="h-3.5 w-3.5"/></button>
            <span className="min-w-6 text-center text-sm" aria-label="Quantity">{item.quantity}</span>
            <button type="button" aria-label={`Increase ${item.name} quantity`} disabled={item.quantity >= item.stock} onClick={() => setQuantity(item.id, item.quantity + 1)} className="grid h-8 w-8 place-items-center rounded-full border disabled:opacity-40"><Plus className="h-3.5 w-3.5"/></button>
            <button type="button" onClick={() => removeFromCart(item.id)} className="ml-auto inline-flex items-center gap-1 text-xs text-[#8b1738]"><Trash2 className="h-3.5 w-3.5"/>Remove</button>
          </div>
          {item.quantity >= item.stock && <p className="mt-2 text-[11px] text-[#8b1738]">Maximum available quantity reached.</p>}
        </div>
      </article>)}
    </div>
    <aside className="h-fit rounded-[18px] bg-[#f1e8dd] p-6">
      <h2 className="font-serif text-2xl">Order summary</h2>
      <div className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div><div className="flex justify-between"><span>Shipping</span><span>Included</span></div><div className="mt-4 flex justify-between border-t border-[#d9a441]/30 pt-4 font-bold"><span>Total</span><span>{formatPrice(subtotal)}</span></div></div>
      <Link href="/checkout" className="mt-6 block rounded-full bg-[#4d4a1c] py-3 text-center text-xs font-bold uppercase text-white">Proceed to checkout</Link>
    </aside>
  </div>;
}
