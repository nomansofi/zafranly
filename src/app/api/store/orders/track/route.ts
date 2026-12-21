import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const parsed = z.object({
    number: z.string().trim().min(5).max(30),
    email: z.string().trim().email().max(200).transform((email) => email.toLowerCase()),
  }).safeParse({ number: request.nextUrl.searchParams.get("number"), email: request.nextUrl.searchParams.get("email") });
  if (!parsed.success) return NextResponse.json({ error: "Enter your order number and checkout email." }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { number: parsed.data.number.toUpperCase() },
    select: {
      number: true, status: true, total: true, createdAt: true, trackingNumber: true, courier: true, addressJson: true,
      user: { select: { email: true } },
      items: { select: { name: true, price: true, quantity: true } },
    },
  });
  if (!order) return NextResponse.json({ error: "We could not find an order matching those details." }, { status: 404 });
  let guestEmail = "";
  try {
    const address: unknown = JSON.parse(order.addressJson);
    if (address && typeof address === "object" && "email" in address && typeof address.email === "string") guestEmail = address.email.toLowerCase();
  } catch (error) {
    console.error("Could not read order delivery details", error);
    return NextResponse.json({ error: "Order details are temporarily unavailable." }, { status: 500 });
  }
  if ((order.user?.email.toLowerCase() || guestEmail) !== parsed.data.email) {
    return NextResponse.json({ error: "We could not find an order matching those details." }, { status: 404 });
  }
  return NextResponse.json({
    order: {
      number: order.number, status: order.status, total: order.total, createdAt: order.createdAt,
      trackingNumber: order.trackingNumber, courier: order.courier, items: order.items,
    },
  });
}
