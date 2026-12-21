import { Footer } from "@/components/store-shell";
import { OrderTracker } from "@/components/order-tracker";

export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<{ number?: string }> }) {
  const { number = "" } = await searchParams;
  return <><section className="mx-auto min-h-[70vh] max-w-[900px] px-5 py-14 md:px-8"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Order updates</p><h1 className="mt-3 font-serif text-5xl">Track your order</h1><p className="mt-4 max-w-xl leading-7 text-[#25221f]/65">Enter the order number and email address used at checkout to see the latest status.</p><div className="mt-8"><OrderTracker initialNumber={number}/></div></section><Footer/></>;
}
