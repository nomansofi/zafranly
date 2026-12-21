import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin-shell";

export default async function Dashboard() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");
  return <AdminShell active="Dashboard"><div className="mb-7"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#536b4d]">Overview</p><h1 className="mt-2 font-serif text-3xl md:text-4xl">Good morning</h1></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Today’s sales","₹0","0 orders"],["Monthly sales","₹0","This month"],["Orders","0","Awaiting fulfillment"],["Low stock","0","Products"]].map(([label,value,note])=> <article key={label} className="rounded-2xl border border-[#d9a441]/20 bg-white p-5 shadow-sm"><p className="text-xs text-[#25221f]/55">{label}</p><p className="mt-3 font-serif text-3xl">{value}</p><p className="mt-2 text-xs text-[#536b4d]">{note}</p></article>)}</div><div className="mt-6 grid gap-5 xl:grid-cols-[1fr_340px]"><section className="min-h-72 rounded-2xl border border-[#d9a441]/20 bg-white p-5"><h2 className="font-serif text-xl">Sales overview</h2><div className="mt-8 flex h-44 items-end gap-3 border-b border-[#d9a441]/20 px-2">{[35,48,42,68,52,76,64].map((h,i)=><span key={i} className="flex-1 rounded-t-lg bg-[#8b1738]/70" style={{height:`${h}%`}}/>)}</div></section><section className="rounded-2xl border border-[#d9a441]/20 bg-white p-5"><h2 className="font-serif text-xl">Recent orders</h2><div className="mt-8 text-center text-sm text-[#25221f]/45">No orders yet</div></section></div></AdminShell>;
}
