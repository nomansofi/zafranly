"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { formatPrice } from "@/lib/store-format";
import { useStorefront } from "@/components/storefront-state";

type CheckoutResult = { id: string; number: string; total: number; paymentMethod: "COD" | "UPI_QR"; paymentQrImage?: string; whatsapp?: string; proofSubmitted?: boolean };
type CheckoutSettings = { whatsapp?: string; paymentQrImage?: string };

export function CheckoutForm({ customer }: { customer: { name: string | null; email: string } }) {
  const { cart, hydrated, clearCart } = useStorefront();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<CheckoutResult | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "UPI_QR">("COD");
  const [settings, setSettings] = useState<CheckoutSettings>({});
  const [proofBusy, setProofBusy] = useState(false);
  const [proofError, setProofError] = useState("");
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const whatsappDigits = (settings.whatsapp || "").replace(/\D/g, "");
  const orderWhatsappDigits = (order?.whatsapp || settings.whatsapp || "").replace(/\D/g, "");
  const orderQrImage = order?.paymentQrImage || settings.paymentQrImage;
  const upiAvailable = Boolean(settings.paymentQrImage && whatsappDigits.length >= 11 && whatsappDigits.length <= 15);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site-settings", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load store payment settings.");
      setSettings(await response.json() as CheckoutSettings);
    }).catch((caught: unknown) => {
      if (caught instanceof Error && caught.name !== "AbortError") console.error(caught);
    });
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/store/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map(({ id, quantity }) => ({ productId: id, quantity })),
          name: formData.get("name"),
          phone: formData.get("phone"),
          line1: formData.get("line1"),
          line2: formData.get("line2"),
          city: formData.get("city"),
          state: formData.get("state"),
          pincode: formData.get("pincode"),
          paymentMethod,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your order could not be placed.");
      setOrder(data.order as CheckoutResult);
      clearCart();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your order could not be placed. Please try again.");
    } finally { setBusy(false); }
  }

  async function submitProof(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setProofBusy(true);
    setProofError("");
    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch(`/api/store/orders/${encodeURIComponent(order.id)}/proof`, { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not upload payment proof.");
      setOrder({ ...order, proofSubmitted: true });
    } catch (caught) {
      setProofError(caught instanceof Error ? caught.message : "Could not upload payment proof. Please try again.");
    } finally { setProofBusy(false); }
  }

  if (order?.paymentMethod === "UPI_QR") return <section className="rounded-[24px] bg-[#f1e8dd] p-6 text-center sm:p-8">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-[#536b4d]">Order received · payment verification pending</p>
    <h2 className="mt-3 font-serif text-3xl">Thank you for shopping with us</h2>
    <p className="mt-3 text-sm">Order <strong>{order.number}</strong> · Total: <strong>{formatPrice(order.total)}</strong></p>
    <p className="mx-auto mt-3 max-w-xl text-sm leading-6">We’ll confirm your order only after an admin verifies the UPI payment in the store’s account. Uploading a screenshot alone does not confirm payment.</p>
    {orderQrImage && <div className="mx-auto mt-6 w-fit rounded-xl bg-white p-4"><Image src={orderQrImage} alt="Store UPI payment QR code" width={240} height={240} unoptimized className="h-56 w-56 object-contain"/><p className="mt-2 text-sm font-semibold">Pay exactly {formatPrice(order.total)}</p><p className="mt-1 max-w-xs text-xs leading-5 text-[#25221f]/65">Scan this code with your UPI app and keep the payment screenshot.</p></div>}
    {order.proofSubmitted ? <div className="mt-6 rounded-xl border border-[#536b4d]/20 bg-white p-5">
      <p role="status" className="text-sm font-semibold text-[#536b4d]">Payment proof uploaded securely for review.</p>
      <p className="mt-2 text-xs text-[#25221f]/65">Attach the same screenshot in WhatsApp so the store can match it to your order.</p>
      <a href={`https://wa.me/${orderWhatsappDigits}?text=${encodeURIComponent(`Hello, I placed order ${order.number} for ${formatPrice(order.total)} and uploaded my UPI payment proof. I am attaching the screenshot here too. Please verify the payment.`)}`} target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-full bg-[#536b4d] px-7 py-3 text-xs font-bold uppercase text-white">Continue on WhatsApp</a>
    </div> : <form onSubmit={submitProof} className="mx-auto mt-6 max-w-xl rounded-xl border border-[#d9a441]/30 bg-white p-5 text-left">
      <label className="block text-xs font-semibold">Upload payment screenshot<input name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-2 block w-full text-sm"/></label>
      <p className="mt-2 text-xs text-[#25221f]/60">JPEG, PNG or WebP, up to 5 MB. Only the store admin can view the uploaded proof.</p>
      {proofError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{proofError}</p>}
      <button type="submit" disabled={proofBusy} className="mt-4 w-full rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50">{proofBusy ? "Uploading proof…" : "Upload proof and continue"}</button>
    </form>}
    <Link href={`/track-order?number=${encodeURIComponent(order.number)}`} className="mt-6 inline-block rounded-full border border-[#8b1738] px-7 py-3 text-xs font-bold uppercase text-[#8b1738]">Track your order</Link>
  </section>;

  if (order) return <section className="rounded-[24px] bg-[#f1e8dd] p-8 text-center">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-[#536b4d]">Order received</p>
    <h2 className="mt-3 font-serif text-3xl">Thank you for shopping with us</h2>
    <p className="mt-3 text-sm">Your order <strong>{order.number}</strong> is confirmed. Please pay the courier when it arrives.</p>
    <p className="mt-2 text-sm">Total: <strong>{formatPrice(order.total)}</strong></p>
    <Link href={`/track-order?number=${encodeURIComponent(order.number)}`} className="mt-6 inline-block rounded-full bg-[#8b1738] px-7 py-3 text-xs font-bold uppercase text-white">Track your order</Link>
  </section>;

  if (!hydrated) return <p className="rounded-2xl bg-[#f1e8dd] p-8 text-center text-sm">Loading your order…</p>;
  if (!cart.length) return <section className="rounded-[24px] bg-[#f1e8dd] p-8 text-center"><h2 className="font-serif text-2xl">Your cart is empty</h2><Link href="/shop" className="mt-5 inline-block rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase text-white">Browse products</Link></section>;

  return <div className="grid gap-8 lg:grid-cols-[1fr_350px]">
    <form onSubmit={submit} className="space-y-5 rounded-[24px] border border-[#d9a441]/30 bg-white/70 p-6 md:p-8">
      <div><h2 className="font-serif text-2xl">Delivery details</h2><p className="mt-1 text-sm text-[#25221f]/60">Enter where you’d like your order delivered.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-semibold">Full name<input name="name" defaultValue={customer.name || ""} required minLength={2} maxLength={120} autoComplete="name" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
        <label className="text-xs font-semibold">Account email<input value={customer.email} readOnly autoComplete="email" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-[#f1e8dd] px-3 text-sm font-normal"/></label>
        <label className="text-xs font-semibold">Phone<input name="phone" type="tel" required minLength={7} maxLength={30} autoComplete="tel" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
        <label className="text-xs font-semibold sm:col-span-2">Address line 1<input name="line1" required minLength={3} maxLength={200} autoComplete="address-line1" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
        <label className="text-xs font-semibold sm:col-span-2">Address line 2 (optional)<input name="line2" maxLength={200} autoComplete="address-line2" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
        <label className="text-xs font-semibold">City<input name="city" required minLength={2} maxLength={100} autoComplete="address-level2" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
        <label className="text-xs font-semibold">State<input name="state" required minLength={2} maxLength={100} autoComplete="address-level1" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
        <label className="text-xs font-semibold">PIN code<input name="pincode" required minLength={4} maxLength={12} autoComplete="postal-code" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
      </div>
      <fieldset className="space-y-3 rounded-xl bg-[#f1e8dd] p-4"><legend className="px-1 text-sm font-bold">Payment method</legend>
        <label className="flex items-start gap-3 text-sm"><input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === "COD"} onChange={() => setPaymentMethod("COD")} className="mt-1 accent-[#8b1738]"/><span><strong>Cash on delivery</strong><span className="mt-1 block text-xs leading-5 text-[#25221f]/65">Pay the order total to the courier when your order is delivered.</span></span></label>
        <label className={`flex items-start gap-3 text-sm ${upiAvailable ? "cursor-pointer" : "cursor-not-allowed opacity-50"}`}><input type="radio" name="paymentMethod" value="UPI_QR" checked={paymentMethod === "UPI_QR"} disabled={!upiAvailable} onChange={() => setPaymentMethod("UPI_QR")} className="mt-1 accent-[#8b1738]"/><span><strong>Pay by UPI QR</strong><span className="mt-1 block text-xs leading-5 text-[#25221f]/65">{upiAvailable ? "Scan and pay, then upload your payment screenshot for manual verification." : "This option will be available when the store adds its QR code and WhatsApp number."}</span></span></label>
        {paymentMethod === "UPI_QR" && upiAvailable && <p className="rounded-lg bg-white p-3 text-xs leading-5 text-[#25221f]/65">Place the order first to see the QR code and verified order total. It will remain pending until the store confirms your payment.</p>}
      </fieldset>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button type="submit" disabled={busy || (paymentMethod === "UPI_QR" && !upiAvailable)} className="w-full rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50">{busy ? "Placing your order…" : "Place order"}</button>
    </form>
    <aside className="h-fit rounded-[24px] bg-[#f1e8dd] p-6"><h2 className="font-serif text-2xl">Your order</h2><div className="mt-5 space-y-3">{cart.map((item) => <div key={item.id} className="flex justify-between gap-4 text-sm"><span>{item.name} × {item.quantity}</span><span className="shrink-0">{formatPrice(item.price * item.quantity)}</span></div>)}</div><div className="mt-5 flex justify-between border-t border-[#d9a441]/30 pt-4 text-sm font-bold"><span>Total</span><span>{formatPrice(subtotal)}</span></div><p className="mt-2 text-xs text-[#25221f]/60">Shipping included{paymentMethod === "COD" ? " · payable on delivery" : ""}</p></aside>
  </div>;
}
