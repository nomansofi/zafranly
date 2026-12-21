import type { ReactNode } from "react";
import { Suspense } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[#f4f1e8]"><Suspense fallback={<div className="grid min-h-screen place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#d9a441] border-t-[#8b1738]" /></div>}>{children}</Suspense></div>;
}
