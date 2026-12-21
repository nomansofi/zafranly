import Image from "next/image";
import Link from "next/link";
import { AddToCartButton, ProductFavorite } from "@/components/product-actions";
import { StoreProduct } from "@/components/storefront-state";
import { formatPrice } from "@/lib/store-format";

type CardProduct = StoreProduct & { weight?: string | null; category: { name: string } };

export function ProductCard({ product, image, compact = false }: { product: CardProduct; image: string; compact?: boolean }) {
  const storeProduct = { id: product.id, slug: product.slug, name: product.name, price: product.price, image, stock: product.stock };
  return <article className="overflow-hidden rounded-[18px] border border-[#d9a441]/20 bg-white/80">
    <div className="relative aspect-square">
      <Link href={`/product/${product.slug}`} className="absolute inset-0">
        <Image src={image} alt={product.name} fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition-transform duration-300 hover:scale-[1.03]"/>
      </Link>
      <ProductFavorite product={storeProduct} className="absolute right-3 top-3 z-10 shadow-sm"/>
    </div>
    <div className={compact ? "p-3 md:p-4" : "p-4"}>
      <p className="text-[9px] uppercase tracking-wider text-[#536b4d]">{product.weight || product.category.name}</p>
      <Link href={`/product/${product.slug}`} className="mt-1 block min-h-11 font-serif text-base leading-5 md:text-lg">{product.name}</Link>
      <div className="mt-3 flex items-center justify-between gap-2"><strong className="text-sm">{formatPrice(product.price)}</strong><span className="text-[10px] text-[#536b4d]">{product.stock > 0 ? "In stock" : "Sold out"}</span></div>
      <AddToCartButton product={storeProduct} className="mt-3 w-full px-3 py-2 text-[10px]"/>
    </div>
  </article>;
}
