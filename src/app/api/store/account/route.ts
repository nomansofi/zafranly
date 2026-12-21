import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { CUSTOMER_COOKIE, getCustomerSession, signCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { sameOrigin } from "@/lib/request-origin";

const credentialsSchema = z.object({
  email: z.string().trim().email().max(200).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(200),
});
const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(120),
  password: z.string().min(12).max(200),
});

function sessionCookie(response: NextResponse, userId: string) {
  response.cookies.set(CUSTOMER_COOKIE, signCustomer(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function GET() {
  const user = await getCustomerSession();
  if (!user) return NextResponse.json({ user: null, orders: [] });
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      number: true, status: true, total: true, createdAt: true, trackingNumber: true, courier: true,
      items: { select: { name: true, quantity: true, price: true } },
    },
  });
  return NextResponse.json({ user, orders });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const body: unknown = await request.json().catch(() => null);
  const action = z.enum(["register", "login"]).safeParse(body && typeof body === "object" ? (body as { action?: unknown }).action : undefined);
  if (!action.success) return NextResponse.json({ error: "Choose sign in or create account." }, { status: 400 });

  if (action.data === "register") {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Check your name, email and password. Passwords must be at least 12 characters." }, { status: 400 });
    try {
      const user = await prisma.user.create({
        data: { name: parsed.data.name, email: parsed.data.email, password: await bcrypt.hash(parsed.data.password, 12), role: "CUSTOMER" },
        select: { id: true, name: true, email: true },
      });
      const response = NextResponse.json({ user }, { status: 201 });
      sessionCookie(response, user.id);
      return response;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
      console.error("Could not register customer", error);
      return NextResponse.json({ error: "Account could not be created. Please try again." }, { status: 500 });
    }
  }

  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || user.role !== "CUSTOMER" || user.blocked || !user.password || !(await bcrypt.compare(parsed.data.password, user.password))) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }
  const response = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  sessionCookie(response, user.id);
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(CUSTOMER_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return response;
}
