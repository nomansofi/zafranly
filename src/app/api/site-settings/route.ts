import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const publicKeys = ["storeName", "tagline", "contactEmail", "contactPhone", "whatsapp", "instagram", "facebook", "announcement", "logoImage", "paymentQrImage"];

export async function GET() {
  const entries = await prisma.siteSetting.findMany({ where: { key: { in: publicKeys } }, select: { key: true, value: true } });
  return NextResponse.json(Object.fromEntries(entries.map(({ key, value }) => [key, value])), {
    headers: { "Cache-Control": "no-store" },
  });
}
