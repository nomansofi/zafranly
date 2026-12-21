import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Leaf, PackageCheck } from "lucide-react";
import { Footer } from "@/components/store-shell";
import { prisma } from "@/lib/prisma";
import { productImage } from "@/lib/product-images";
import { AddToCartButton, ProductFavorite } from "@/components/product-actions";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { category: { select: { name: true, slug: true } }, images: { orderBy: { order: "asc" } } },
  });
  if (!product) notFound();

  return <>
    <section className="mx-auto grid max-w-[1180px] gap-8 px-5 py-10 md:grid-cols-2 md:gap-14 md:px-8 md:py-16">
      <div className="relative min-h-[340px] overflow-hidden rounded-[24px] bg-[#f1e8dd] sm:min-h-[500px]">
        <Image src={productImage(product.images, product.name, product.category.slug)} alt={product.images[0]?.alt || product.name} fill priority unoptimized sizes="(max-width:768px) 100vw, 50vw" className="object-cover"/>
      </div>
      <div className="flex flex-col justify-center">
        <Link href={`/shop?category=${product.category.slug}`} className="text-[10px] font-bold uppercase tracking-[.2em] text-[#536b4d]">{product.category.name}</Link>
        <h1 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">{product.name}</h1>
        {product.shortDescription && <p className="mt-4 text-base leading-7 text-[#25221f]/70">{product.shortDescription}</p>}
        <div className="mt-6 flex items-baseline gap-3"><strong className="font-serif text-3xl">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(product.price)}</strong>{product.compareAtPrice && product.compareAtPrice > product.price && <del className="text-sm text-[#25221f]/45">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(product.compareAtPrice)}</del>}</div>
        <div className="mt-5 flex items-center gap-3"><AddToCartButton product={{ id: product.id, slug: product.slug, name: product.name, price: product.price, image: productImage(product.images, product.name, product.category.slug), stock: product.stock }} className="min-w-[190px]"/><ProductFavorite product={{ id: product.id, slug: product.slug, name: product.name, price: product.price, image: productImage(product.images, product.name, product.category.slug), stock: product.stock }} className="h-11 w-11 border border-[#d9a441]/50 bg-white"/></div>
        <div className={`mt-4 flex items-center gap-2 text-sm ${product.stock > 0 ? "text-[#536b4d]" : "text-[#8b1738]"}`}><PackageCheck className="h-4 w-4"/>{product.stock > 0 ? `${product.stock} available` : "Currently out of stock"}</div>
        <div className="my-7 h-px bg-[#d9a441]/30"/>
        {product.description ? <div className="whitespace-pre-line text-sm leading-7 text-[#25221f]/75">{product.description}</div> : <p className="text-sm leading-7 text-[#25221f]/60">A carefully selected {product.category.name.toLowerCase()} piece from Jammu &amp; Kashmir.</p>}
        <dl className="mt-7 space-y-3 rounded-2xl bg-[#f1e8dd] p-5 text-sm">
          {product.weight && <div className="flex justify-between gap-4"><dt className="text-[#25221f]/55">Weight / material</dt><dd className="text-right font-medium">{product.weight}</dd></div>}
          {product.origin && product.originVerified && <div className="flex justify-between gap-4"><dt className="text-[#25221f]/55">Verified origin</dt><dd className="flex items-center gap-1 text-right font-medium"><Leaf className="h-4 w-4 text-[#536b4d]"/>{product.origin}</dd></div>}
          <div className="flex justify-between gap-4"><dt className="text-[#25221f]/55">Availability</dt><dd className="flex items-center gap-1 font-medium"><Check className="h-4 w-4 text-[#536b4d]"/>{product.stock > 0 ? "Ready to order" : "Out of stock"}</dd></div>
        </dl>
        <p className="mt-5 text-xs leading-5 text-[#25221f]/50">Shipping and delivery information is confirmed during checkout.</p>
      </div>
    </section>
    <Footer/>
  </>;
}
