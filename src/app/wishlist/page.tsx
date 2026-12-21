import { Footer } from "@/components/store-shell";
import { WishlistView } from "@/components/wishlist-view";

export default function WishlistPage() {
  return <><section className="mx-auto min-h-[70vh] max-w-[1180px] px-5 py-14 md:px-8"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Saved for later</p><h1 className="mt-3 mb-8 font-serif text-5xl">Your Wishlist</h1><WishlistView/></section><Footer/></>;
}
