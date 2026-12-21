import Link from "next/link";
import { Footer } from "@/components/store-shell";
import { ProductCard } from "@/components/product-card";
import { prisma } from "@/lib/prisma";
import { productImage } from "@/lib/product-images";

type Props = { searchParams: Promise<{ category?: string; q?: string; collection?: string }> };

export default async function Shop({ searchParams }: Props) {
  const filters = await searchParams;
  const category = filters.category?.replaceAll("&", "and").trim().toLowerCase();
  const query = filters.q?.trim().slice(0, 100);
  const collection = filters.collection?.trim().toLowerCase();
  const products = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      ...(category ? { category: { slug: category } } : {}),
      ...(query ? { OR: [
        { name: { contains: query } },
        { shortDescription: { contains: query } },
        { description: { contains: query } },
        { category: { name: { contains: query } } },
      ] } : {}),
      ...(collection ? { collectionItems: { some: { collection: { slug: collection, active: true } } } } : {}),
    },
    orderBy: [{ bestseller: "desc" }, { updatedAt: "desc" }],
    include: { category: { select: { name: true, slug: true } }, images: { orderBy: { order: "asc" }, take: 1 } },
  });
  const categories = await prisma.category.findMany({ orderBy: { order: "asc" }, select: { name: true, slug: true } });
  const heading = query ? `Search: ${query}` : collection ? collection.replaceAll("-", " ") : "Shop Kashmir";

  return <>
    <section className="bg-[#f1e8dd] px-5 py-12"><div className="mx-auto max-w-[1180px]"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">Zafranly marketplace</p><h1 className="mt-3 font-serif text-5xl capitalize">{heading}</h1>
      <div className="mt-8 flex gap-3 overflow-x-auto pb-2"><Link href="/shop" className={`whitespace-nowrap rounded-full border border-[#d9a441]/50 px-5 py-2 text-xs ${!category ? "bg-[#8b1738] text-white" : ""}`}>All</Link>{categories.map((item) => <Link key={item.slug} href={`/shop?category=${item.slug}`} className={`whitespace-nowrap rounded-full border border-[#d9a441]/50 px-5 py-2 text-xs ${category === item.slug ? "bg-[#8b1738] text-white" : ""}`}>{item.name}</Link>)}</div>
    </div></section>
    <section className="px-5 py-10 md:px-8"><div className="mx-auto max-w-[1180px]"><div className="mb-6 flex items-center justify-between"><p className="text-sm">{products.length} product{products.length === 1 ? "" : "s"}</p><form action="/search" className="flex items-center gap-2"><input name="q" defaultValue={query} aria-label="Search products" placeholder="Search products" className="h-10 w-44 rounded-full border border-[#d9a441]/45 bg-white px-4 text-xs sm:w-64"/><button className="rounded-full bg-[#4d4a1c] px-4 py-2.5 text-xs font-bold uppercase text-white">Search</button></form></div>
      {products.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{products.map((product) => <ProductCard key={product.id} product={{...product, image: productImage(product.images, product.name, product.category.slug)}} image={productImage(product.images, product.name, product.category.slug)}/>)}</div> : <div className="rounded-2xl border border-dashed border-[#d9a441]/40 bg-white/70 p-10 text-center"><h2 className="font-serif text-2xl">No products found</h2><p className="mt-2 text-sm text-[#25221f]/55">Try a different search or browse all collections.</p><Link href="/shop" className="mt-5 inline-block rounded-full bg-[#8b1738] px-6 py-3 text-xs font-bold uppercase text-white">View all products</Link></div>}
    </div></section>
    <Footer/>
  </>;
}
