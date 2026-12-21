"use client";

import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { ImageUploadField } from "@/components/image-upload-field";

export type AdminProfile = { name: string | null; email: string; image: string | null };
export type SettingEntry = { key: string; value: string };

const fields = [
  ["storeName", "Store name", "Zafranly"],
  ["tagline", "Brand tagline", "J&K Ka Apna Marketplace"],
  ["contactEmail", "Business email", "hello@zafranly.com"],
  ["contactPhone", "Business phone", "+91 ..."],
  ["whatsapp", "WhatsApp support number", "+91 ..."],
  ["instagram", "Instagram URL", "https://instagram.com/..."],
  ["facebook", "Facebook URL", "https://facebook.com/..."],
  ["announcement", "Announcement strip", "Current store notice"],
  ["logoImage", "Brand logo image", ""],
  ["paymentQrImage", "Payment QR image", ""],
] as const;

export function SettingsManager({ profile, initialSettings }: { profile: AdminProfile; initialSettings: SettingEntry[] }) {
  const values = Object.fromEntries(initialSettings.map(({ key, value }) => [key, value]));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save(form: FormData) {
    setBusy(true); setError(""); setNotice("");
    const newPassword = String(form.get("newPassword") ?? "");
    const settings = Object.fromEntries(fields.map(([key]) => [key, String(form.get(key) ?? "")]));
    try {
      const response = await fetch("/api/admin/manage/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            name: form.get("name"),
            email: form.get("email"),
            currentPassword: form.get("currentPassword"),
            image: String(form.get("profileImage") ?? ""),
            ...(newPassword ? { newPassword } : {}),
          },
          settings,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your settings.");
      setNotice("Profile and store settings saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save settings.");
    } finally { setBusy(false); }
  }

  return <>
    <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#536b4d]">Store administration</p><h1 className="mt-2 font-serif text-4xl">Settings & profile</h1><p className="mt-2 text-sm text-[#25221f]/55">Update your admin account and the public store details.</p></div>
    {notice && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
    {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <form action={save} className="space-y-6">
      <section className="rounded-2xl border border-[#d9a441]/20 bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Admin profile</h2><p className="mt-1 text-sm text-[#25221f]/55">Your sign-in and account information.</p><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field name="name" label="Display name" required defaultValue={profile.name ?? ""}/><Field name="email" label="Admin email" type="email" required defaultValue={profile.email}/><ImageUploadField label="Profile photo (optional)" name="profileImage" multiple={false} initialValue={profile.image ?? ""}/><Field name="currentPassword" label="Current password" type="password" autoComplete="current-password"/><Field name="newPassword" label="New password (optional)" type="password" minLength={12} autoComplete="new-password" hint="Use at least 12 characters to change your password."/></div></section>
      <section className="rounded-2xl border border-[#d9a441]/20 bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Public store settings</h2><p className="mt-1 text-sm text-[#25221f]/55">These values are reflected on public storefront components.</p><div className="mt-5 grid gap-4 sm:grid-cols-2">{fields.filter(([key]) => key !== "logoImage" && key !== "paymentQrImage").map(([key,label,placeholder])=><Field key={key} name={key} label={label} defaultValue={values[key] ?? ""} placeholder={placeholder}/>)}</div><div className="mt-5"><ImageUploadField label="Store logo image (optional)" name="logoImage" multiple={false} initialValue={values.logoImage ?? ""}/></div></section>
      <section className="rounded-2xl border border-[#d9a441]/20 bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl">Order payments</h2><p className="mt-1 text-sm text-[#25221f]/55">Customers can pay by UPI QR or cash on delivery. Add your store WhatsApp number above with its country code (for example, +91…) and upload your payment QR below. Orders paid by QR remain pending until you verify the transfer and mark them paid. Refund UPI payments separately before marking an order refunded.</p><div className="mt-5"><ImageUploadField label="UPI payment QR image" name="paymentQrImage" multiple={false} initialValue={values.paymentQrImage ?? ""} hint="This QR code is visible to customers at checkout. Upload a clear JPEG, PNG or WebP image (up to 5 MB)."/></div></section>
      <div className="flex justify-end"><button disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#8b1738] px-7 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-60">{busy ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>}Save settings</button></div>
    </form>
  </>;
}

function Field({ name, label, defaultValue = "", placeholder, required = false, type = "text", minLength, autoComplete, hint }: { name: string; label: string; defaultValue?: string; placeholder?: string; required?: boolean; type?: string; minLength?: number; autoComplete?: string; hint?: string }) {
  return <label className="block text-xs font-semibold text-[#25221f]">{label}<input name={name} type={type} required={required} minLength={minLength} autoComplete={autoComplete} defaultValue={defaultValue} placeholder={placeholder} className="mt-2 h-11 w-full rounded-xl border border-[#d9a441]/35 bg-white px-3 text-sm outline-none focus:border-[#8b1738]"/>{hint && <span className="mt-1 block font-normal text-[#25221f]/50">{hint}</span>}</label>;
}
