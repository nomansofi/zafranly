import { Footer } from "@/components/store-shell";
import { CartView } from "@/components/cart-view";

export default function Cart() {
  return <><section className="mx-auto min-h-[65vh] max-w-[1180px] px-5 py-14"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Your bag</p><h1 className="mt-3 font-serif text-5xl">Shopping Cart</h1><div className="mt-10"><CartView/></div></section><Footer/></>;
}
