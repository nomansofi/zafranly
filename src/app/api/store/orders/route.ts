import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCustomerSession } from "@/lib/customer-auth";
import { getCloudflareD1, isD1GuardFailure } from "@/lib/cloudflare-d1";
import { createOrderOnD1 } from "@/lib/d1-store-operations";
import { prisma } from "@/lib/prisma";
import { sameOrigin } from "@/lib/request-origin";

const checkoutSchema = z.object({
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(50) })).min(1).max(30),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().default(""),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pincode: z.string().trim().regex(/^[0-9A-Za-z -]{4,12}$/),
  paymentMethod: z.enum(["COD", "UPI_QR"]).optional().default("COD"),
});

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const customer = await getCustomerSession();
  if (!customer) return NextResponse.json({ error: "Sign in to place an order.", code: "CUSTOMER_AUTH_REQUIRED" }, { status: 401 });
  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter valid delivery and item details.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });

  const { items, paymentMethod, ...submittedAddress } = parsed.data;
  const address = { ...submittedAddress, email: customer.email };
  let paymentDetails: { paymentQrImage: string; whatsapp: string } | null = null;
  if (paymentMethod === "UPI_QR") {
    const settings = await prisma.siteSetting.findMany({
      where: { key: { in: ["paymentQrImage", "whatsapp"] } },
      select: { key: true, value: true },
    });
    const values = Object.fromEntries(settings.map(({ key, value }) => [key, value]));
    const whatsappDigits = String(values.whatsapp || "").replace(/\D/g, "");
    if (!values.paymentQrImage || whatsappDigits.length < 11 || whatsappDigits.length > 15) {
      return NextResponse.json({ error: "UPI payment is not set up yet. Please choose cash on delivery or contact the store." }, { status: 409 });
    }
    paymentDetails = { paymentQrImage: values.paymentQrImage, whatsapp: values.whatsapp };
  }
  const quantities = new Map<string, number>();
  for (const item of items) quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
  if (quantities.size !== items.length) return NextResponse.json({ error: "Each product may only appear once in the cart." }, { status: 400 });

  const products = await prisma.product.findMany({
    where: { id: { in: [...quantities.keys()] }, status: "PUBLISHED" },
    select: { id: true, name: true, price: true, stock: true },
  });
  if (products.length !== quantities.size) return NextResponse.json({ error: "One or more products are no longer available." }, { status: 409 });
  for (const product of products) {
    const quantity = quantities.get(product.id) || 0;
    if (product.stock < quantity) return NextResponse.json({ error: `${product.name} does not have enough stock. Please update your cart.` }, { status: 409 });
  }

  const subtotal = products.reduce((sum, product) => sum + product.price * (quantities.get(product.id) || 0), 0);
  if (!Number.isSafeInteger(subtotal)) return NextResponse.json({ error: "The order amount is too large to process." }, { status: 400 });
  const number = `ZAF-${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
  const addressJson = JSON.stringify({ ...address, line2: address.line2 || "" });

  try {
    const database = await getCloudflareD1();
    let order: { id: string; number: string; total: number };
    if (database) {
      order = await createOrderOnD1(database, {
        orderId: crypto.randomUUID(),
        number,
        userId: customer.id,
        subtotal,
        addressJson,
        address,
        paymentMethod,
        products: products.map((product) => ({
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: quantities.get(product.id) || 0,
        })),
      });
    } else {
      order = await prisma.$transaction(async (tx) => {
        for (const product of products) {
          const updated = await tx.product.updateMany({
            where: { id: product.id, status: "PUBLISHED", stock: { gte: quantities.get(product.id) || 0 } },
            data: { stock: { decrement: quantities.get(product.id) || 0 } },
          });
          if (updated.count !== 1) throw new Error(`INSUFFICIENT_STOCK:${product.name}`);
        }
        const created = await tx.order.create({
          data: {
            number,
            userId: customer.id,
            status: "PENDING",
            subtotal,
            shipping: 0,
            tax: 0,
            discount: 0,
            total: subtotal,
            addressJson,
            items: { create: products.map((product) => ({ productId: product.id, name: product.name, price: product.price, quantity: quantities.get(product.id) || 0 })) },
            payment: { create: { provider: paymentMethod, status: "PENDING", amount: subtotal } },
          },
          select: { id: true, number: true, total: true },
        });
        await tx.address.create({
          data: { userId: customer.id, name: address.name, phone: address.phone, line1: address.line1, line2: address.line2 || null, city: address.city, state: address.state, pincode: address.pincode, isDefault: false },
        });
        return created;
      });
    }
    return NextResponse.json({ order: { ...order, paymentMethod, ...(paymentDetails || {}) } }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("INSUFFICIENT_STOCK:")) {
      return NextResponse.json({ error: `${error.message.slice("INSUFFICIENT_STOCK:".length)} is no longer available in the requested quantity.` }, { status: 409 });
    }
    if (isD1GuardFailure(error, "checkout")) {
      return NextResponse.json({ error: "One or more products are no longer available in the requested quantity." }, { status: 409 });
    }
    console.error("Could not reserve checkout order", error);
    return NextResponse.json({ error: "Your order could not be placed. Please try again." }, { status: 500 });
  }
}
