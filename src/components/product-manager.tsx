"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Check, ChevronDown, ImagePlus, LoaderCircle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { ImageUploadField } from "@/components/image-upload-field";

export type ProductCategory = { id: string; name: string };
export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  category: { name: string };
  shortDescription: string | null;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  weight: string | null;
  origin: string | null;
  originVerified: boolean;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  featured: boolean;
  bestseller: boolean;
  images: { url: string; alt: string | null }[];
};

type ProductDraft = {
  name: string;
  sku: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  weight: string;
  origin: string;
  originVerified: boolean;
  status: "DRAFT" | "PUBLISHED";
  featured: boolean;
  bestseller: boolean;
  imageUrls: string;
};

function draftFromProduct(product: AdminProduct): ProductDraft {
  return {
    name: product.name, sku: product.sku, categoryId: product.categoryId,
    shortDescription: product.shortDescription ?? "", description: product.description ?? "",
    price: String(product.price), compareAtPrice: product.compareAtPrice === null ? "" : String(product.compareAtPrice),
    stock: String(product.stock), weight: product.weight ?? "", origin: product.origin ?? "",
    originVerified: product.originVerified, status: product.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    featured: product.featured, bestseller: product.bestseller,
    imageUrls: product.images.map((image) => image.url).join("\n"),
  };
}

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export function ProductManager({ initialProducts, categories }: { initialProducts: AdminProduct[]; categories: ProductCategory[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => !query || [product.name, product.sku, product.category.name].some((value) => value.toLowerCase().includes(query)));
  }, [products, search]);

  function startCreate() {
    setError(""); setNotice(""); setEditing(null); setCreating(true);
  }
  function startEdit(product: AdminProduct) {
    setError(""); setNotice(""); setCreating(false); setEditing(product);
  }
  function closeEditor() {
    if (busy) return;
    setCreating(false); setEditing(null); setError("");
  }

  async function save(formData: FormData) {
    setBusy(true); setError(""); setNotice("");
    const imageUrls = String(formData.get("imageUrls") ?? "").split("\n").map((url) => url.trim()).filter(Boolean);
    const body = {
      name: String(formData.get("name") ?? ""),
      sku: String(formData.get("sku") ?? ""),
      categoryId: String(formData.get("categoryId") ?? ""),
      shortDescription: String(formData.get("shortDescription") ?? ""),
      description: String(formData.get("description") ?? ""),
      price: Number(formData.get("price")),
      compareAtPrice: formData.get("compareAtPrice") ? Number(formData.get("compareAtPrice")) : null,
      stock: Number(formData.get("stock")),
      weight: String(formData.get("weight") ?? ""),
      origin: String(formData.get("origin") ?? ""),
      originVerified: formData.get("originVerified") === "on",
      status: String(formData.get("status")),
      featured: formData.get("featured") === "on",
      bestseller: formData.get("bestseller") === "on",
      imageUrls,
    };

    try {
      const response = await fetch("/api/admin/products", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, product: body } : body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save product.");
      const saved = result.product as AdminProduct;
      setProducts((current) => editing ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
      setCreating(false); setEditing(null);
      setNotice(editing ? "Product updated." : "Product created.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save product.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(product: AdminProduct) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/products", {
        method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: product.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete product.");
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setNotice("Product deleted.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete product.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#536b4d]">Catalogue</p><h1 className="mt-2 font-serif text-4xl">Products</h1><p className="mt-2 text-sm text-[#25221f]/55">Add products, update pricing and stock, and control what appears in your store.</p></div>
        <button onClick={startCreate} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#8b1738] px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#70122e]"><Plus className="h-4 w-4"/>Add product</button>
      </div>

      {notice && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      {error && !creating && !editing && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="overflow-hidden rounded-2xl border border-[#d9a441]/20 bg-white">
        <div className="flex flex-col gap-3 border-b border-[#d9a441]/15 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-serif text-xl">Your catalogue</h2><p className="mt-1 text-xs text-[#25221f]/50">{products.length} product{products.length === 1 ? "" : "s"}</p></div>
          <label className="flex h-10 items-center gap-2 rounded-full border border-[#d9a441]/30 px-4 sm:w-72"><Search className="h-4 w-4 text-[#536b4d]"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, SKU or category" className="min-w-0 flex-1 bg-transparent text-xs outline-none" aria-label="Search products"/></label>
        </div>
        {filteredProducts.length ? <div className="divide-y divide-[#d9a441]/10">
          {filteredProducts.map((product) => <article key={product.id} className="flex flex-wrap items-center gap-3 p-4 sm:gap-4">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#f1e8dd]">{product.images[0]?.url ? <Image src={product.images[0].url} alt={product.images[0].alt || product.name} fill unoptimized sizes="56px" className="object-cover"/> : <ImagePlus className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 text-[#536b4d]/50"/>}</div>
            <div className="min-w-[140px] flex-1"><h3 className="font-medium">{product.name}</h3><p className="mt-1 text-xs text-[#25221f]/50">{product.sku} · {product.category.name}</p></div>
            <div className="w-24"><p className="font-semibold">{formatPrice(product.price)}</p><p className="mt-1 text-xs text-[#25221f]/50">{product.stock} in stock</p></div>
            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${product.status === "PUBLISHED" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>{product.status === "PUBLISHED" ? "Published" : "Draft"}</span>
            <div className="ml-auto flex gap-2"><button onClick={() => startEdit(product)} aria-label={`Edit ${product.name}`} className="grid h-9 w-9 place-items-center rounded-full border border-[#d9a441]/30 hover:bg-[#f7f1e7]"><Pencil className="h-4 w-4"/></button><button disabled={busy} onClick={() => remove(product)} aria-label={`Delete ${product.name}`} className="grid h-9 w-9 place-items-center rounded-full border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4"/></button></div>
          </article>)}
        </div> : <div className="grid min-h-64 place-items-center p-8 text-center"><div><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#f1e8dd] text-[#536b4d]"><ImagePlus className="h-5 w-5"/></div><h3 className="mt-4 font-serif text-xl">{search ? "No matching products" : "Your catalogue is empty"}</h3><p className="mt-2 max-w-sm text-sm text-[#25221f]/55">{search ? "Try another product name, SKU or category." : "Add your first product with its name, price, stock and product details."}</p>{!search && <button onClick={startCreate} className="mt-5 rounded-full bg-[#8b1738] px-5 py-3 text-xs font-bold uppercase text-white">Add your first product</button>}</div></div>}
      </section>

      {(creating || editing) && <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#19170f]/55 p-3 sm:p-6" role="presentation">
        <section role="dialog" aria-modal="true" aria-labelledby="product-editor-title" className="mx-auto my-2 max-w-3xl rounded-2xl bg-[#f7f1e7] shadow-2xl sm:my-8">
          <header className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b border-[#d9a441]/25 bg-[#f7f1e7] px-5 py-4 sm:px-7"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#536b4d]">Product details</p><h2 id="product-editor-title" className="mt-1 font-serif text-2xl">{editing ? "Edit product" : "Add a product"}</h2></div><button onClick={closeEditor} disabled={busy} aria-label="Close product form" className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5"><X className="h-5 w-5"/></button></header>
          <form action={save} className="space-y-5 p-5 sm:p-7">
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name *" name="name" required defaultValue={editing ? draftFromProduct(editing).name : ""} placeholder="e.g. Kashmiri Mongra Saffron"/>
              <Field label="SKU" name="sku" defaultValue={editing ? editing.sku : ""} placeholder="Unique stock code"/>
              <label className="block text-xs font-semibold text-[#25221f]">Category *<span className="relative mt-2 block"><select name="categoryId" required defaultValue={editing?.categoryId ?? categories[0]?.id ?? ""} className="h-11 w-full appearance-none rounded-xl border border-[#d9a441]/35 bg-white px-3 pr-9 text-sm outline-none focus:border-[#8b1738]"><option value="" disabled>Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4"/></span></label>
              <Field label="Net weight / material" name="weight" defaultValue={editing ? editing.weight ?? "" : ""} placeholder="e.g. 1 g, Pashmina"/>
              <Field label="Selling price (₹) *" name="price" type="number" required min="0" step="1" defaultValue={editing ? String(editing.price) : ""} placeholder="1249"/>
              <Field label="Compare-at price (₹)" name="compareAtPrice" type="number" min="0" step="1" defaultValue={editing?.compareAtPrice ? String(editing.compareAtPrice) : ""} placeholder="Only if there is a real discount"/>
              <Field label="Stock quantity *" name="stock" type="number" required min="0" step="1" defaultValue={editing ? String(editing.stock) : "0"} placeholder="0"/>
              <label className="block text-xs font-semibold text-[#25221f]">Publishing status<span className="relative mt-2 block"><select name="status" defaultValue={editing?.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT"} className="h-11 w-full appearance-none rounded-xl border border-[#d9a441]/35 bg-white px-3 pr-9 text-sm outline-none focus:border-[#8b1738]"><option value="DRAFT">Save as draft</option><option value="PUBLISHED">Publish product</option></select><ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4"/></span></label>
              <Field label="Product origin" name="origin" defaultValue={editing ? editing.origin ?? "" : ""} placeholder="e.g. Pampore, Kashmir"/>
              <Field label="Short description" name="shortDescription" defaultValue={editing ? editing.shortDescription ?? "" : ""} placeholder="One-line product summary"/>
            </div>
            <label className="block text-xs font-semibold text-[#25221f]">Full description<textarea name="description" rows={4} defaultValue={editing ? editing.description ?? "" : ""} placeholder="Describe the product, its materials, care instructions and other useful details." className="mt-2 w-full resize-y rounded-xl border border-[#d9a441]/35 bg-white px-3 py-3 text-sm outline-none focus:border-[#8b1738]"/></label>
            <ImageUploadField label="Product images" name="imageUrls" initialValue={editing ? draftFromProduct(editing).imageUrls : ""}/>
            <div className="grid gap-3 rounded-xl border border-[#d9a441]/25 bg-white/70 p-4 sm:grid-cols-2">
              <CheckField name="originVerified" defaultChecked={editing?.originVerified ?? false} label="Origin details are verified"/>
              <CheckField name="featured" defaultChecked={editing?.featured ?? false} label="Feature on the homepage"/>
              <CheckField name="bestseller" defaultChecked={editing?.bestseller ?? false} label="Mark as a bestseller"/>
            </div>
            <footer className="flex flex-col-reverse gap-3 border-t border-[#d9a441]/20 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={closeEditor} disabled={busy} className="h-11 rounded-full border border-[#d9a441]/50 px-6 text-xs font-bold uppercase tracking-wider">Cancel</button><button disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#8b1738] px-7 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-60">{busy ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Check className="h-4 w-4"/>}{editing ? "Save changes" : "Create product"}</button></footer>
          </form>
        </section>
      </div>}
    </>
  );
}

function Field(props: { label: string; name: string; type?: string; required?: boolean; defaultValue?: string; placeholder?: string; min?: string; step?: string }) {
  return <label className="block text-xs font-semibold text-[#25221f]">{props.label}<input name={props.name} type={props.type ?? "text"} required={props.required} min={props.min} step={props.step} defaultValue={props.defaultValue} placeholder={props.placeholder} className="mt-2 h-11 w-full rounded-xl border border-[#d9a441]/35 bg-white px-3 text-sm outline-none focus:border-[#8b1738]"/></label>;
}

function CheckField({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return <label className="flex items-center gap-2 text-xs"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 accent-[#8b1738]"/>{label}</label>;
}
