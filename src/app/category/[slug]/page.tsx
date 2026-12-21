import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/store-shell";
import { ProductCard } from "@/components/product-card";
import { prisma } from "@/lib/prisma";
import { productImage } from "@/lib/product-images";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) notFound();
  const products = await prisma.product.findMany({
    where: { categoryId: category.id, status: "PUBLISHED" },
    orderBy: [{ bestseller: "desc" }, { updatedAt: "desc" }],
    include: { category: { select: { name: true, slug: true } }, images: { orderBy: { order: "asc" }, take: 1 } },
  });
  return <>
    <section className="bg-[#f1e8dd] px-5 py-12"><div className="mx-auto max-w-[1180px]"><Link href="/shop" className="text-xs font-bold uppercase text-[#536b4d]">Shop all</Link><h1 className="mt-3 font-serif text-5xl">{category.name}</h1>{category.description && <p className="mt-4 max-w-2xl leading-7 text-[#25221f]/65">{category.description}</p>}</div></section>
    <section className="mx-auto min-h-[45vh] max-w-[1180px] px-5 py-10 md:px-8">{products.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{products.map((product) => <ProductCard key={product.id} product={{...product, image: productImage(product.images, product.name, category.slug)}} image={productImage(product.images, product.name, category.slug)}/>)}</div> : <p className="rounded-xl bg-[#f1e8dd] p-8 text-sm">There are no published products in this collection yet.</p>}</section>
    <Footer/>
  </>;
}
