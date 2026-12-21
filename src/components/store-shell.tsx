"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, Home, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStorefront } from "@/components/storefront-state";

type StoreSettings = { storeName?: string; tagline?: string; announcement?: string; contactEmail?: string; contactPhone?: string; whatsapp?: string; instagram?: string; facebook?: string };
type StoreCategory = { id: string; name: string; slug: string };

function Logo({ light=false, settings }: { light?: boolean; settings?: StoreSettings }) {
  const name = settings?.storeName || "Zafranly";
  const tagline = settings?.tagline || "J&K Ka Apna Marketplace";
  return <Link href="/" aria-label={`${name} home — ${tagline}`} className="flex shrink-0 items-center gap-2">
    <Image src="/images/brand/zafranly-logo-mark.jpg" alt="" width={128} height={128} unoptimized className={light ? "h-20 w-20 object-contain" : "h-12 w-12 object-contain sm:h-14 sm:w-14"}/>
    <span className={light ? "text-[#f7f1e7]" : "text-[#2e3114]"}>
      <span className={light ? "block font-serif text-2xl leading-none" : "block font-serif text-lg leading-none sm:text-xl"}>{name}</span>
      <span className={light ? "mt-1 block whitespace-nowrap text-[9px] text-[#f7f1e7]/70" : "mt-1 block whitespace-nowrap text-[8px] text-[#536b4d] sm:text-[9px]"}>{tagline}</span>
    </span>
  </Link>
}

export function StoreShell({ children }: { children: React.ReactNode }) {
  const { cart, hydrated } = useStorefront();
  const cartCount = hydrated ? cart.reduce((sum, item) => sum + item.quantity, 0) : 0;
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const [settings, setSettings] = useState<StoreSettings>({});
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  useEffect(() => {
    if (!menu) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menu]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site-settings", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load store settings.");
      setSettings(await response.json() as StoreSettings);
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name !== "AbortError") console.error(error);
    });
    fetch("/api/store/categories", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load store categories.");
      const data: { categories: StoreCategory[] } = await response.json();
      setCategories(data.categories);
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name !== "AbortError") console.error(error);
    });
    return () => controller.abort();
  }, []);
  if (pathname.startsWith("/admin")) return <>{children}</>;
  return <>
    {announcementVisible && <div className="announcement relative flex min-h-9 items-center justify-center px-10 text-center text-[10px] font-semibold uppercase tracking-[.16em] text-white">{settings.announcement || "Discover products and crafts from Jammu & Kashmir"}<button aria-label="Dismiss announcement" onClick={()=>setAnnouncementVisible(false)} className="absolute right-3"><X className="h-3.5 w-3.5"/></button></div>}
    <header className="sticky top-0 z-40 border-b border-[#d9a441]/20 bg-[#f8f4ec]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-4 md:h-20">
        <button aria-label="Open menu" aria-expanded={menu} aria-controls="store-menu" onClick={()=>setMenu(true)} className="rounded-full p-2 transition-colors hover:bg-[#d9a441]/15 focus-visible:outline-offset-2 md:hidden"><Menu className="h-6 w-6"/></button>
        <Logo settings={settings}/>
        <nav className="hidden items-center gap-7 text-xs font-semibold tracking-[.08em] md:flex">{(categories.length ? categories.slice(0, 4) : [{ id: "all", name: "Shop", slug: "" }]).map((category) => <Link key={category.id} href={category.slug ? `/shop?category=${encodeURIComponent(category.slug)}` : "/shop"} className="uppercase">{category.name}</Link>)}{categories.length > 4 && <Link href="/shop">MORE</Link>}</nav>
        <div className="flex items-center gap-4"><Link href="/search" aria-label="Search" className="hidden sm:block"><Search className="h-5 w-5"/></Link><Link href="/account" aria-label="Account" className="hidden sm:block"><UserRound className="h-5 w-5"/></Link><Link href="/wishlist" aria-label="Wishlist" className="hidden sm:block"><Heart className="h-5 w-5"/></Link><Link href="/cart" aria-label={`Cart, ${cartCount} items`} className="relative"><ShoppingBag className="h-5 w-5"/><span className="absolute -right-2 -top-2 grid h-4 w-4 place-items-center rounded-full bg-[#8b1738] text-[9px] text-white">{cartCount}</span></Link></div>
      </div>
      <form action="/search" className="mx-auto flex max-w-[1180px] gap-2 px-4 pb-3 md:hidden"><div className="flex flex-1 items-center rounded-full border border-[#d9a441]/40 bg-white px-4"><Search className="mr-2 h-4 w-4 text-[#536b4d]"/><input name="q" aria-label="Search products" placeholder="Search saffron, shawls, crafts…" className="h-10 w-full bg-transparent text-sm outline-none"/></div></form>
    </header>
    {menu && <div className="fixed inset-0 z-50 flex bg-black/35 backdrop-blur-[2px]"><button type="button" aria-label="Close menu" onClick={()=>setMenu(false)} className="absolute inset-0 h-full w-full cursor-default"/><aside id="store-menu" role="dialog" aria-modal="true" aria-label="Store navigation" className="relative h-full w-[86%] max-w-sm overflow-y-auto bg-[#f7f1e7] p-6 shadow-2xl"><div className="mb-7 flex items-center justify-between"><Logo/><button aria-label="Close menu" onClick={()=>setMenu(false)} className="rounded-full p-2 hover:bg-[#d9a441]/15"><X/></button></div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#536b4d]">Shop</p><Link href="/shop" onClick={()=>setMenu(false)} className="block border-b border-[#d9a441]/20 py-3.5 font-serif text-xl">All products</Link>{categories.map((category)=><Link key={category.id} href={`/shop?category=${encodeURIComponent(category.slug)}`} onClick={()=>setMenu(false)} className="block border-b border-[#d9a441]/20 py-3.5 font-serif text-xl">{category.name}</Link>)}<p className="mb-2 mt-7 text-[10px] font-bold uppercase tracking-[.18em] text-[#536b4d]">Discover</p>{[["Our story","/about"],["Stories","/stories"],["Artisans","/artisans"],["Contact","/contact"]].map(([label,href])=><Link key={href} href={href} onClick={()=>setMenu(false)} className="block border-b border-[#d9a441]/20 py-3 font-medium">{label}</Link>)}<div className="mt-6 grid grid-cols-2 gap-3"><Link href="/account" onClick={()=>setMenu(false)} className="flex items-center justify-center gap-2 rounded-full border border-[#d9a441]/50 px-4 py-3 text-sm"><UserRound className="h-4 w-4"/>Account</Link><Link href="/wishlist" onClick={()=>setMenu(false)} className="flex items-center justify-center gap-2 rounded-full border border-[#d9a441]/50 px-4 py-3 text-sm"><Heart className="h-4 w-4"/>Wishlist</Link></div></aside></div>}
    <main className="pb-20 md:pb-0">{children}</main>
    <nav className="fixed bottom-0 left-0 right-0 z-40 grid h-[64px] grid-cols-5 border-t border-[#d9a441]/30 bg-[#f8f4ec]/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(37,34,31,0.06)] backdrop-blur sm:h-[68px] md:hidden" aria-label="Mobile navigation"><Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={`flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${pathname === "/" ? "font-bold text-[#8b1738]" : "text-[#25221f]/70"}`}><Home className="h-5 w-5"/>Home</Link><button aria-expanded={menu} aria-controls="store-menu" onClick={()=>setMenu(true)} className={`flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${menu ? "font-bold text-[#8b1738]" : "text-[#25221f]/70"}`}><Menu className="h-5 w-5"/>Menu</button><Link href="/search" aria-current={pathname.startsWith("/search") ? "page" : undefined} className={`flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${pathname.startsWith("/search") ? "font-bold text-[#8b1738]" : "text-[#25221f]/70"}`}><Search className="h-5 w-5"/>Search</Link><Link href="/cart" aria-label={`Cart, ${cartCount} items`} aria-current={pathname.startsWith("/cart") || pathname.startsWith("/checkout") ? "page" : undefined} className={`relative flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${pathname.startsWith("/cart") || pathname.startsWith("/checkout") ? "font-bold text-[#8b1738]" : "text-[#25221f]/70"}`}><ShoppingBag className="h-5 w-5"/>{cartCount > 0 && <span className="absolute left-[calc(50%+4px)] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#8b1738] px-1 text-[9px] text-white">{cartCount}</span>}Cart</Link><Link href="/account" aria-current={pathname.startsWith("/account") ? "page" : undefined} className={`flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${pathname.startsWith("/account") ? "font-bold text-[#8b1738]" : "text-[#25221f]/70"}`}><UserRound className="h-5 w-5"/>Account</Link></nav>
  </>
}

export function Footer() {
  const [settings, setSettings] = useState<StoreSettings>({});
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site-settings", { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load store settings.");
      setSettings(await response.json() as StoreSettings);
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name !== "AbortError") console.error(error);
    });
    return () => controller.abort();
  }, []);
  return <footer className="bg-[#2e3114] px-5 pb-12 pt-14 text-[#f7f1e7] md:px-10"><div className="mx-auto grid max-w-[1180px] gap-10 md:grid-cols-[1.5fr_repeat(4,1fr)]"><div><Logo light settings={settings}/><p className="mt-5 max-w-xs text-sm leading-7 text-[#f7f1e7]/70">Discover the products, people and craft traditions of Jammu & Kashmir.</p><div className="mt-4 space-y-1 text-xs text-[#f7f1e7]/70">{settings.contactEmail&&<p>{settings.contactEmail}</p>}{settings.contactPhone&&<p>{settings.contactPhone}</p>}</div></div>{[["Shop",["All Products","Featured Categories","Bestsellers"]],["About",["Our Story","Artisan Stories","Contact Us"]],["Help",["FAQs","Track Order","Shipping","Returns & Refunds"]],["Legal",["Terms & Conditions","Privacy Policy","Shipping Policy"]]].map(([title,links])=>{const items=links as string[]; return <div key={title as string}><h3 className="mb-4 font-serif text-lg">{title as string}</h3>{items.map(x=><Link href={x==="Track Order"?"/track-order":x==="Artisan Stories"?"/artisans":x==="Our Story"?"/about":x==="Contact Us"?"/contact":x==="FAQs"?"/faqs":x.includes("Privacy")?"/privacy":x.includes("Terms")?"/terms":x.includes("Shipping")?"/shipping-policy":x.includes("Returns")?"/returns-refunds":"/shop"} key={x} className="mb-2 block text-xs text-[#f7f1e7]/75">{x}</Link>)}</div>})}</div><div className="mx-auto mt-12 flex max-w-[1180px] justify-between border-t border-[#d9a441]/20 pt-6 text-[10px] text-[#f7f1e7]/60"><span>© 2026 {settings.storeName || "Zafranly"}</span><span>{settings.tagline || "J&K Ka Apna Marketplace"}</span></div></footer>
}
