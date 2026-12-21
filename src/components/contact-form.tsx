"use client";

import { FormEvent, useState } from "react";

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/store/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your message could not be sent.");
      setSent(true);
      form.reset();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Your message could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-[#d9a441]/30 bg-white/70 p-6 md:p-8">
    <label className="block text-xs font-semibold">Name<input name="name" required minLength={2} maxLength={120} autoComplete="name" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
    <label className="block text-xs font-semibold">Email<input name="email" type="email" required maxLength={200} autoComplete="email" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
    <label className="block text-xs font-semibold">Phone (optional)<input name="phone" type="tel" maxLength={30} autoComplete="tel" className="mt-2 h-11 w-full rounded-lg border border-[#d9a441]/35 bg-white px-3 text-sm font-normal"/></label>
    <label className="block text-xs font-semibold">Message<textarea name="message" required minLength={10} maxLength={5000} rows={5} className="mt-2 w-full rounded-lg border border-[#d9a441]/35 bg-white p-3 text-sm font-normal"/></label>
    {message && <p role="alert" className="text-sm text-red-800">{message}</p>}
    {sent && <p role="status" className="text-sm text-[#536b4d]">Thanks for reaching out. Your message has been received.</p>}
    <button type="submit" disabled={busy} className="rounded-full bg-[#8b1738] px-7 py-3 text-xs font-bold uppercase text-white disabled:opacity-50">{busy ? "Sending…" : "Send message"}</button>
  </form>;
}
