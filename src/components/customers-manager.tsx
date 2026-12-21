"use client";

import { useState } from "react";
import { LoaderCircle, Search } from "lucide-react";

export type AdminCustomer = {
  id: string;
  name: string | null;
  email: string;
  blocked: boolean;
  createdAt: string;
  orders: { id: string; number: string; status: string; total: number; createdAt: string }[];
};

export function CustomersManager({ initialCustomers }: { initialCustomers: AdminCustomer[] }) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const visible = customers.filter((customer) => `${customer.name ?? ""} ${customer.email}`.toLowerCase().includes(query.toLowerCase()));

  async function toggle(customer: AdminCustomer) {
    setBusy(customer.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/manage/customers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: customer.id, blocked: !customer.blocked }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update customer.");
      setCustomers((current) => current.map((item) => item.id === customer.id ? { ...item, blocked: data.blocked as boolean } : item));
      setNotice(`${customer.name || customer.email} ${customer.blocked ? "unblocked" : "blocked"}.`);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not update customer."); }
    finally { setBusy(null); }
  }

  return <>
    <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#536b4d]">Customer accounts</p><h1 className="mt-2 font-serif text-4xl">Customers</h1><p className="mt-2 text-sm text-[#25221f]/55">Review customer profiles, order history and account access.</p></div>
    {notice && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}{error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <section className="overflow-hidden rounded-2xl border border-[#d9a441]/20 bg-white"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9a441]/15 p-4"><div><h2 className="font-serif text-xl">{customers.length} customers</h2><p className="text-xs text-[#25221f]/50">Customer accounts and order history</p></div><label className="flex h-10 items-center gap-2 rounded-full border border-[#d9a441]/30 px-4 sm:w-72"><Search className="h-4 w-4 text-[#536b4d]"/><input aria-label="Search customers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email" className="min-w-0 flex-1 text-xs outline-none"/></label></header>
      {visible.length ? <div className="divide-y divide-[#d9a441]/10">{visible.map((customer) => <article key={customer.id} className="flex flex-wrap items-center gap-4 p-4"><div className="grid h-11 w-11 place-items-center rounded-full bg-[#f1e8dd] font-serif text-lg text-[#8b1738]">{(customer.name || customer.email).slice(0, 1).toUpperCase()}</div><div className="min-w-[180px] flex-1"><h3 className="font-medium">{customer.name || "Customer"}</h3><p className="text-xs text-[#25221f]/55">{customer.email} · Joined {new Date(customer.createdAt).toLocaleDateString("en-IN")}</p><details className="mt-2 text-xs"><summary className="cursor-pointer text-[#536b4d]">{customer.orders.length} orders</summary><div className="mt-2 space-y-1">{customer.orders.map((order) => <p key={order.id}>{order.number} · {order.status} · ₹{order.total}</p>)}</div></details></div><span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${customer.blocked ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>{customer.blocked ? "Blocked" : "Active"}</span><button disabled={busy === customer.id} onClick={() => void toggle(customer)} className={`h-9 rounded-full border px-4 text-xs font-bold disabled:opacity-60 ${customer.blocked ? "border-green-200 text-green-800" : "border-red-200 text-red-700"}`}>{busy === customer.id ? <LoaderCircle className="h-4 w-4 animate-spin"/> : customer.blocked ? "Unblock" : "Block"}</button></article>)}</div> : <div className="grid min-h-64 place-items-center text-sm text-[#25221f]/50">{query ? "No customers match your search." : "No customer accounts yet."}</div>}
    </section>
  </>;
}
