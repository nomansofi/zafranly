"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { formatPrice } from "@/lib/store-format";

type Order = {
  number: string;
  status: string;
  total: number;
  createdAt: string;
  trackingNumber: string | null;
  courier: string | null;
  items: { name: string; quantity: number; price: number }[];
};
type AccountData = { user: { id: string; name: string | null; email: string } | null; orders: Order[] };

export function AccountManager({ returnTo }: { returnTo?: string }) {
  const [data, setData] = useState<AccountData>({ user: null, orders: [] });
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadAccount = useCallback(async () => {
    const response = await fetch("/api/store/account");
    if (!response.ok) throw new Error("Could not load your account.");
    setData(await response.json() as AccountData);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/store/account")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load your account.");
        return await response.json() as AccountData;
      })
      .then((account) => { if (active) setData(account); })
      .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : "Could not load your account."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch("/api/store/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...values, action: mode }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign in.");
      if (returnTo) {
        window.location.assign(returnTo);
        return;
      }
      await loadAccount();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/store/account", { method: "DELETE" });
      if (!response.ok) throw new Error("Could not sign out.");
      setData({ user: null, orders: [] });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="rounded-2xl bg-[#f1e8dd] p-8 text-center text-sm">Loading account…</p>;
  if (data.user) return <div className="space-y-8">
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-[#f1e8dd] p-6"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#536b4d]">Signed in</p><h2 className="mt-2 font-serif text-2xl">{data.user.name || data.user.email}</h2><p className="mt-1 text-sm text-[#25221f]/60">{data.user.email}</p></div><button type="button" disabled={busy} onClick={signOut} className="rounded-full border border-[#8b1738] px-5 py-2 text-xs font-bold uppercase text-[#8b1738]">Sign out</button></section>
    <section><h2 className="mb-4 font-serif text-3xl">Your orders</h2>{data.orders.length ? <div className="space-y-4">{data.orders.map((order) => <article key={order.number} className="rounded-[18px] border border-[#d9a441]/30 bg-white/70 p-5"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs text-[#25221f]/55">Order {order.number}</p><p className="mt-1 text-sm">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p></div><div className="text-right"><p className="font-bold">{formatPrice(order.total)}</p><p className="mt-1 text-xs uppercase text-[#536b4d]">{order.status.toLowerCase()}</p></div></div><ul className="mt-4 space-y-1 border-t border-[#d9a441]/20 pt-3 text-sm">{order.items.map((item, index) => <li key={`${order.number}-${index}`}>{item.name} × {item.quantity}</li>)}</ul>{order.trackingNumber && <p className="mt-3 text-xs">Tracking: {order.courier || "Courier"} · {order.trackingNumber}</p>}<Link href={`/track-order?number=${encodeURIComponent(order.number)}`} className="mt-4 inline-block text-xs font-bold uppercase text-[#8b1738] underline">Track order</Link></article>)}</div> : <p className="rounded-xl bg-[#f1e8dd] p-6 text-sm text-[#25221f]/65">You haven’t placed an order yet. <Link href="/shop" className="font-semibold text-[#8b1738] underline">Browse the shop</Link>.</p>}</section>
    {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
  </div>;

  return <section className="mx-auto max-w-lg rounded-[24px] border border-[#d9a441]/30 bg-white/70 p-6 md:p-8">
    {returnTo && <p className="mb-5 rounded-xl bg-[#f1e8dd] p-4 text-sm">Sign in or create an account to continue to checkout.</p>}
    <div className="mb-6 flex rounded-full bg-[#f1e8dd] p-1"><button type="button" onClick={() => { setMode("login"); setError(""); }} className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${mode === "login" ? "bg-[#8b1738] text-white" : ""}`}>Sign in</button><button type="button" onClick={() => { setMode("register"); setError(""); }} className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${mode === "register" ? "bg-[#8b1738] text-white" : ""}`}>Create account</button></div>
    <form onSubmit={submit} className="space-y-4">
      {mode === "register" && <label className="block text-xs font-semibold">Name<input name="name" required minLength={2} maxLength={120} autoComplete="name" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>}
      <label className="block text-xs font-semibold">Email<input name="email" type="email" required autoComplete="email" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
      <label className="block text-xs font-semibold">Password<input name="password" type="password" required minLength={mode === "register" ? 12 : 8} maxLength={200} autoComplete={mode === "register" ? "new-password" : "current-password"} className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/>{mode === "register" && <span className="mt-1 block font-normal text-[#25221f]/55">Use at least 12 characters.</span>}</label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button type="submit" disabled={busy} className="w-full rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50">{busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}</button>
    </form>
  </section>;
}
