"use client";

import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";

export function ImageUploadField({
  label = "Image",
  name = "imageUrls",
  multiple = true,
  initialValue = "",
  hint = "Upload JPEG, PNG or WebP files (up to 5 MB each).",
}: {
  label?: string;
  name?: string;
  multiple?: boolean;
  initialValue?: string;
  hint?: string;
}) {
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.set("file", file);
        const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || `Could not upload ${file.name}.`);
        urls.push(data.url as string);
      }
      setValue((previous) => multiple ? [...previous.split("\n").map((line) => line.trim()).filter(Boolean), ...urls].join("\n") : urls.join("\n"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Image upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <label htmlFor={`${name}-urls`} className="block text-xs font-semibold text-[#25221f]">{label}</label>
      <p className="mt-1 text-xs font-normal text-[#25221f]/50">{hint}</p>
      <textarea id={`${name}-urls`} name={name} rows={2} value={value} onChange={(event) => setValue(event.target.value)} placeholder="Uploaded image paths appear here" className="mt-2 w-full rounded-xl border border-[#d9a441]/35 bg-white px-3 py-3 text-sm outline-none focus:border-[#8b1738]"/>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} onChange={(event) => void upload(event.target.files)} className="sr-only" aria-label={`Choose ${label.toLowerCase()} file`}/>
        <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-full border border-[#d9a441]/50 bg-white px-4 text-xs font-semibold disabled:opacity-60">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <ImagePlus className="h-4 w-4"/>}
          {busy ? "Uploading…" : "Upload image"}
        </button>
        <span className="text-[11px] text-[#25221f]/45">You can also paste public image URLs above.</span>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
