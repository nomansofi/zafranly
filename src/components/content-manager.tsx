"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, ImagePlus, LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react";
import { ImageUploadField } from "@/components/image-upload-field";

export type ContentKind = "categories" | "stories" | "artisans";
export type ContentRow = {
  id: string;
  name?: string;
  title?: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
  excerpt?: string | null;
  content?: string;
  image?: string | null;
  coverImage?: string | null;
  photo?: string | null;
  author?: string | null;
  type?: string;
  status?: string;
  order?: number;
  showOnHomepage?: boolean;
  craft?: string;
  region?: string | null;
  story?: string;
  gallery?: string;
  consent?: boolean;
  published?: boolean;
};

const headings: Record<ContentKind, { title: string; caption: string; add: string }> = {
  categories: { title: "Categories", caption: "Organize the Zafranly marketplace and homepage collections.", add: "Add category" },
  stories: { title: "Stories", caption: "Publish the people and craft journeys behind Zafranly.", add: "Add story" },
  artisans: { title: "Artisans", caption: "Manage maker profiles. Consent is required before publishing.", add: "Add artisan" },
};
const singular: Record<ContentKind, "category" | "story" | "artisan"> = {
  categories: "category",
  stories: "story",
  artisans: "artisan",
};

function TextField({ name, label, defaultValue = "", required = false, type = "text", placeholder = "" }: { name: string; label: string; defaultValue?: string | number; required?: boolean; type?: string; placeholder?: string }) {
  return <label className="block text-xs font-semibold">{label}<input name={name} type={type} required={required} defaultValue={defaultValue} placeholder={placeholder} min={type === "number" ? 0 : undefined} className="mt-2 h-11 w-full rounded-xl border border-[#d9a441]/35 bg-white px-3 text-sm outline-none focus:border-[#8b1738]"/></label>;
}

function CheckField({ name, label, checked = false }: { name: string; label: string; checked?: boolean }) {
  return <label className="flex items-center gap-2 text-sm"><input name={name} type="checkbox" defaultChecked={checked} className="h-4 w-4 accent-[#8b1738]"/>{label}</label>;
}

export function ContentManager({ kind, initialRows }: { kind: ContentKind; initialRows: ContentRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const [editing, setEditing] = useState<ContentRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const copy = headings[kind];

  function openCreate() { setError(""); setNotice(""); setEditing(null); setCreating(true); }
  function close() { if (!busy) { setCreating(false); setEditing(null); setError(""); } }

  async function save(form: FormData) {
    setBusy(true); setError(""); setNotice("");
    let data: Record<string, unknown>;
    if (kind === "categories") {
      data = { name: form.get("name"), description: form.get("description"), image: form.get("image") || "", icon: form.get("icon"), order: Number(form.get("order") || 0), showOnHomepage: form.get("showOnHomepage") === "on" };
    } else if (kind === "stories") {
      data = { title: form.get("title"), excerpt: form.get("excerpt"), content: form.get("content"), coverImage: form.get("coverImage") || "", author: form.get("author"), type: form.get("type"), status: form.get("status") };
    } else {
      const gallery = String(form.get("gallery") ?? "").split("\n").map((url) => url.trim()).filter(Boolean);
      data = { name: form.get("name"), craft: form.get("craft"), region: form.get("region"), photo: form.get("photo") || "", story: form.get("story"), gallery, consent: form.get("consent") === "on", published: form.get("published") === "on" };
    }

    try {
      const response = await fetch(`/api/admin/manage/${kind}`, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(editing ? { id: editing.id, data } : data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Could not save ${kind.slice(0, -1)}.`);
      const saved = result[singular[kind]] as ContentRow;
      setRows((current) => editing ? current.map((row) => row.id === saved.id ? saved : row) : [saved, ...current]);
      setCreating(false); setEditing(null); setNotice(`${copy.title.slice(0, -1)} saved.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save this item.");
    } finally { setBusy(false); }
  }

  async function remove(row: ContentRow) {
    const label = row.name ?? row.title ?? "this item";
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/manage/${kind}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete this item.");
      setRows((current) => current.filter((item) => item.id !== row.id)); setNotice("Item deleted.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not delete this item."); }
    finally { setBusy(false); }
  }

  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#536b4d]">Store content</p><h1 className="mt-2 font-serif text-4xl">{copy.title}</h1><p className="mt-2 text-sm text-[#25221f]/55">{copy.caption}</p></div><button onClick={openCreate} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#8b1738] px-5 text-xs font-bold uppercase tracking-wider text-white"><Plus className="h-4 w-4"/>{copy.add}</button></div>
    {notice && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
    {error && !creating && !editing && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <section className="overflow-hidden rounded-2xl border border-[#d9a441]/20 bg-white"><div className="border-b border-[#d9a441]/15 p-4"><p className="font-serif text-xl">{rows.length} {copy.title.toLowerCase()}</p></div>
      {rows.length ? <div className="divide-y divide-[#d9a441]/10">{rows.map((row) => {
        const title = row.name ?? row.title ?? "Untitled";
        const image = row.image ?? row.coverImage ?? row.photo;
        const status = kind === "categories" ? row.showOnHomepage ? "Homepage" : "Hidden" : kind === "stories" ? row.status : row.published ? "Published" : "Draft";
        return <article key={row.id} className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f1e8dd]">{image ? <Image src={image} alt={title} fill unoptimized sizes="48px" className="object-cover"/> : <ImagePlus className="h-5 w-5 text-[#536b4d]/50"/>}</div>
          <div className="min-w-[150px] flex-1"><h2 className="font-medium">{title}</h2><p className="mt-1 text-xs text-[#25221f]/50">{kind === "categories" ? row.slug : kind === "stories" ? row.type : `${row.craft}${row.region ? ` · ${row.region}` : ""}`}</p></div>
          <span className="rounded-full bg-[#f1e8dd] px-3 py-1 text-[10px] font-bold uppercase">{status}</span>
          {kind === "artisans" && <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${row.consent ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>{row.consent ? "Consent recorded" : "Consent needed"}</span>}
          <div className="ml-auto flex gap-2"><button onClick={() => { setError(""); setNotice(""); setCreating(false); setEditing(row); }} aria-label={`Edit ${title}`} className="grid h-9 w-9 place-items-center rounded-full border border-[#d9a441]/30"><Pencil className="h-4 w-4"/></button><button disabled={busy} onClick={() => void remove(row)} aria-label={`Delete ${title}`} className="grid h-9 w-9 place-items-center rounded-full border border-red-200 text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4"/></button></div>
        </article>;
      })}</div> : <div className="grid min-h-64 place-items-center p-8 text-center"><div><h2 className="font-serif text-2xl">No {copy.title.toLowerCase()} yet</h2><p className="mt-2 text-sm text-[#25221f]/55">Add content here to manage it on your store.</p><button onClick={openCreate} className="mt-5 rounded-full bg-[#8b1738] px-5 py-3 text-xs font-bold uppercase text-white">{copy.add}</button></div></div>}
    </section>
    {(creating || editing) && <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#19170f]/55 p-3 sm:p-6"><section role="dialog" aria-modal="true" aria-labelledby="content-dialog-title" className="mx-auto my-2 max-w-2xl rounded-2xl bg-[#f7f1e7] shadow-2xl sm:my-8">
      <header className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b border-[#d9a441]/25 bg-[#f7f1e7] px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#536b4d]">{copy.title}</p><h2 id="content-dialog-title" className="mt-1 font-serif text-2xl">{editing ? `Edit ${copy.title.slice(0, -1).toLowerCase()}` : copy.add}</h2></div><button onClick={close} disabled={busy} aria-label="Close form"><X/></button></header>
      <form action={save} className="space-y-4 p-5 sm:p-7">
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {kind === "categories" && <>
          <TextField name="name" label="Category name *" required defaultValue={editing?.name} placeholder="e.g. Dry Fruits"/>
          <label className="block text-xs font-semibold">Description<textarea name="description" rows={3} defaultValue={editing?.description ?? ""} className="mt-2 w-full rounded-xl border border-[#d9a441]/35 bg-white p-3 text-sm"/></label>
          <ImageUploadField label="Category image" name="image" multiple={false} initialValue={editing?.image ?? ""}/>
          <div className="grid gap-4 sm:grid-cols-2"><TextField name="icon" label="Icon name (optional)" defaultValue={editing?.icon ?? ""}/><TextField name="order" label="Display order" type="number" defaultValue={editing?.order ?? rows.length}/></div>
          <CheckField name="showOnHomepage" label="Show this category on the homepage" checked={editing?.showOnHomepage ?? true}/>
        </>}
        {kind === "stories" && <>
          <TextField name="title" label="Story title *" required defaultValue={editing?.title} placeholder="A craft tradition from Kashmir"/>
          <div className="grid gap-4 sm:grid-cols-2"><TextField name="type" label="Story type *" required defaultValue={editing?.type ?? "Our Story"} placeholder="Our Story, Meet the Makers…"/><TextField name="author" label="Author" defaultValue={editing?.author ?? ""}/></div>
          <TextField name="excerpt" label="Short excerpt" defaultValue={editing?.excerpt ?? ""} placeholder="A short introduction"/>
          <ImageUploadField label="Cover image" name="coverImage" multiple={false} initialValue={editing?.coverImage ?? ""}/>
          <label className="block text-xs font-semibold">Story content *<textarea name="content" required rows={10} defaultValue={editing?.content ?? ""} placeholder="Write the story. Plain text is supported." className="mt-2 w-full rounded-xl border border-[#d9a441]/35 bg-white p-3 text-sm leading-6"/></label>
          <label className="block text-xs font-semibold">Status<select name="status" defaultValue={editing?.status ?? "DRAFT"} className="mt-2 h-11 w-full rounded-xl border border-[#d9a441]/35 bg-white px-3"><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select></label>
        </>}
        {kind === "artisans" && <>
          <div className="grid gap-4 sm:grid-cols-2"><TextField name="name" label="Artisan name *" required defaultValue={editing?.name} placeholder="Name"/><TextField name="craft" label="Craft / role *" required defaultValue={editing?.craft} placeholder="Saffron grower"/></div>
          <TextField name="region" label="Village / region" defaultValue={editing?.region ?? ""} placeholder="Pampore, Kashmir"/>
          <ImageUploadField label="Profile photo" name="photo" multiple={false} initialValue={editing?.photo ?? ""}/>
          <label className="block text-xs font-semibold">Artisan story *<textarea name="story" required rows={6} defaultValue={editing?.story ?? ""} className="mt-2 w-full rounded-xl border border-[#d9a441]/35 bg-white p-3 text-sm leading-6"/></label>
          <ImageUploadField label="Gallery images (optional)" name="gallery" initialValue={editing?.gallery ?? ""}/>
          <div className="space-y-3 rounded-xl border border-[#d9a441]/25 bg-white/70 p-4"><CheckField name="consent" label="I have permission to publish this person's profile and images" checked={editing?.consent ?? false}/><CheckField name="published" label="Publish artisan profile" checked={editing?.published ?? false}/><p className="text-xs text-[#25221f]/50">Publishing is blocked unless consent is confirmed.</p></div>
        </>}
        <footer className="flex flex-col-reverse gap-3 border-t border-[#d9a441]/20 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={close} disabled={busy} className="h-11 rounded-full border border-[#d9a441]/50 px-6 text-xs font-bold uppercase">Cancel</button><button disabled={busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#8b1738] px-7 text-xs font-bold uppercase text-white disabled:opacity-60">{busy ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Check className="h-4 w-4"/>}Save</button></footer>
      </form>
    </section></div>}
  </>;
}
