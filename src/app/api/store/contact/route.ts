import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sameOrigin } from "@/lib/request-origin";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(30).optional().default(""),
  message: z.string().trim().min(10).max(5000),
});

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid name, email and message." }, { status: 400 });
  try {
    await prisma.contactMessage.create({ data: { ...parsed.data, phone: parsed.data.phone || null } });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Could not save contact message", error);
    return NextResponse.json({ error: "Your message could not be sent. Please try again." }, { status: 500 });
  }
}
