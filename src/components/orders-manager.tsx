"use client";

import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";

export type AdminOrder = {
  id: string;
  number: string;
  status: string;
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  addressJson: string;
  trackingNumber: string | null;
  courier: string | null;
  refundNote: string | null;
  createdAt: string;
  user: { name: string | null; email: string } | null;
  items: { id: string; name: string; price: number; quantity: number }[];
  payment: { provider: string; status: string } | null;
  paymentProofUrl: string | null;
};

const states = ["PENDING", "PAID", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export function OrdersManager({ initialOrders }: { initialOrders: AdminOrder[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save(order: AdminOrder, form: FormData) {
    setBusy(order.id); setError(""); setNotice("");
    const body = { id: order.id, status: form.get("status"), trackingNumber: form.get("trackingNumber"), courier: form.get("courier"), refundNote: form.get("refundNote") };
    try {
      const response = await fetch("/api/admin/manage/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update order.");
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, ...result.order } : item));
        setNotice(result.refundPending ? `Refund for order ${order.number} was submitted and is waiting for confirmation.` : `Order ${order.number} updated.`);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not update order."); }
    finally { setBusy(null); }
  }

  return <>
    <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#536b4d]">Fulfillment</p><h1 className="mt-2 font-serif text-4xl">Orders</h1><p className="mt-2 text-sm text-[#25221f]/55">Review order items, payment and customer delivery details; update order status and tracking. Verify UPI payments in your bank or UPI app before marking them paid. Refund UPI orders separately before marking them refunded.</p></div>
    {notice && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
    {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <section className="overflow-hidden rounded-2xl border border-[#d9a441]/20 bg-white"><div className="border-b border-[#d9a441]/15 p-4"><h2 className="font-serif text-xl">{orders.length} order{orders.length === 1 ? "" : "s"}</h2></div>
      {orders.length ? <div className="divide-y divide-[#d9a441]/15">{orders.map((order) => {
        let address: Record<string, unknown> = {};
        try { address = JSON.parse(order.addressJson) as Record<string, unknown>; } catch { address = {}; }
        return <article key={order.id} className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{order.number}</h3><p className="mt-1 text-xs text-[#25221f]/55">{new Date(order.createdAt).toLocaleString("en-IN")} · {order.user?.name || "Guest"} {order.user?.email ? `· ${order.user.email}` : ""}</p></div><div className="text-right"><p className="font-serif text-xl">{money(order.total)}</p><p className="text-xs text-[#25221f]/50">{order.payment?.provider || "Payment"} · {order.payment?.status || order.status}</p>{order.paymentProofUrl && <a href={order.paymentProofUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-[#8b1738] underline">View payment proof (admin only)</a>}</div></div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="rounded-xl bg-[#f7f1e7] p-4"><h4 className="text-xs font-bold uppercase tracking-wider">Items</h4>{order.items.map((item) => <p key={item.id} className="mt-2 flex justify-between gap-3 text-sm"><span>{item.name} × {item.quantity}</span><span>{money(item.price * item.quantity)}</span></p>)}<p className="mt-3 border-t border-[#d9a441]/30 pt-3 text-xs text-[#25221f]/60">Subtotal {money(order.subtotal)} · Shipping {money(order.shipping)} · Tax {money(order.tax)} · Discount {money(order.discount)}</p></div>
            <div className="rounded-xl bg-[#f7f1e7] p-4"><h4 className="text-xs font-bold uppercase tracking-wider">Ship to</h4><p className="mt-2 whitespace-pre-line text-sm leading-6">{Object.values(address).filter((value) => typeof value === "string" || typeof value === "number").join(", ") || "Address details unavailable"}</p></div>
          </div>
          <form action={(form) => save(order, form)} className="mt-4 grid gap-3 rounded-xl border border-[#d9a441]/25 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs font-semibold">Status<select name="status" defaultValue={order.status} className="mt-2 h-10 w-full rounded-lg border border-[#d9a441]/35 bg-white px-2 text-sm">{states.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
            <label className="text-xs font-semibold">Courier<input name="courier" defaultValue={order.courier ?? ""} placeholder="Courier name" className="mt-2 h-10 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm"/></label>
            <label className="text-xs font-semibold sm:col-span-2">Tracking number<input name="trackingNumber" defaultValue={order.trackingNumber ?? ""} placeholder="Tracking ID" className="mt-2 h-10 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm"/></label>
            <label className="text-xs font-semibold sm:col-span-2 lg:col-span-1">Refund note<input name="refundNote" defaultValue={order.refundNote ?? ""} placeholder="Optional note" className="mt-2 h-10 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm"/></label>
            <button disabled={busy === order.id} className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-full bg-[#8b1738] px-4 text-xs font-bold uppercase text-white disabled:opacity-60">{busy === order.id ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>}Save update</button>
          </form>
        </article>;
      })}</div> : <div className="grid min-h-64 place-items-center text-center"><div><h2 className="font-serif text-2xl">No orders yet</h2><p className="mt-2 text-sm text-[#25221f]/55">New customer orders will appear here.</p></div></div>}
    </section>
  </>;
}
