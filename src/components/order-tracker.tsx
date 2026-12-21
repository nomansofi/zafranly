"use client";

import { FormEvent, useState } from "react";
import { formatPrice } from "@/lib/store-format";

type TrackedOrder = {
  number: string;
  status: string;
  total: number;
  createdAt: string;
  trackingNumber: string | null;
  courier: string | null;
  items: { name: string; price: number; quantity: number }[];
};

const stages = ["PENDING", "PAID", "PACKED", "SHIPPED", "DELIVERED"];

export function OrderTracker({ initialNumber }: { initialNumber: string }) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) params.set(key, String(value));
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      const response = await fetch(`/api/store/orders/track?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Order could not be found.");
      setOrder(data.order as TrackedOrder);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Order could not be found.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-6">
    <form onSubmit={submit} className="grid gap-4 rounded-[22px] border border-[#d9a441]/30 bg-white/70 p-6 sm:grid-cols-2">
      <label className="text-xs font-semibold">Order number<input name="number" defaultValue={initialNumber} required minLength={5} maxLength={30} className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
      <label className="text-xs font-semibold">Checkout email<input name="email" type="email" required maxLength={200} className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
      {error && <p role="alert" className="text-sm text-red-800 sm:col-span-2">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase text-white disabled:opacity-50 sm:col-span-2">{busy ? "Looking up order…" : "Find my order"}</button>
    </form>
    {order && <article className="rounded-[22px] bg-[#f1e8dd] p-6"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs text-[#25221f]/55">Order {order.number}</p><p className="mt-1 text-sm">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p></div><div className="text-right"><p className="font-bold">{formatPrice(order.total)}</p><p className="mt-1 text-xs font-bold uppercase text-[#536b4d]">{order.status.toLowerCase()}</p></div></div>
      {stages.includes(order.status) && <ol className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">{stages.map((stage, index) => {const current = stages.indexOf(order.status); const done = index <= current; return <li key={stage} className={`rounded-xl p-3 text-center text-[10px] font-bold uppercase ${done ? "bg-[#536b4d] text-white" : "bg-white/70 text-[#25221f]/45"}`}>{stage.toLowerCase()}</li>;})}</ol>}
      {["CANCELLED", "REFUNDED"].includes(order.status) && <p className="mt-5 text-sm">This order is {order.status.toLowerCase()}.</p>}
      {order.trackingNumber && <p className="mt-5 text-sm">Courier: {order.courier || "Not specified"} · Tracking: <strong>{order.trackingNumber}</strong></p>}
      <ul className="mt-5 space-y-2 border-t border-[#d9a441]/30 pt-4 text-sm">{order.items.map((item, index) => <li key={`${order.number}-${index}`} className="flex justify-between gap-4"><span>{item.name} × {item.quantity}</span><span>{formatPrice(item.price * item.quantity)}</span></li>)}</ul>
    </article>}
  </div>;
}
