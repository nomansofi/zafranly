import { redirect } from "next/navigation";
import { AccountManager } from "@/components/account-manager";
import { Footer } from "@/components/store-shell";
import { getCustomerSession } from "@/lib/customer-auth";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ next }, customer] = await Promise.all([searchParams, getCustomerSession()]);
  const returnTo = next === "/checkout" ? next : undefined;
  if (customer && returnTo) redirect(returnTo);
  return <><section className="mx-auto min-h-[70vh] max-w-[1180px] px-5 py-14 md:px-8"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Your Zafranly</p><h1 className="mt-3 mb-8 font-serif text-5xl">Account</h1><AccountManager returnTo={returnTo}/></section><Footer/></>;
}
