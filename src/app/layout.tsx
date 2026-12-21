import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import { StoreShell } from "@/components/store-shell";
import { StorefrontProvider } from "@/components/storefront-state";
import { Suspense } from "react";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Zafranly | J&K Ka Apna Marketplace",
  description: "Discover saffron, dry fruits, crafts and stories from Jammu & Kashmir.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${lora.variable}`}>
      <body><StorefrontProvider><Suspense fallback={<>{children}</>}><StoreShell>{children}</StoreShell></Suspense></StorefrontProvider></body>
    </html>
  );
}
