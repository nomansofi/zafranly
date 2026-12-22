import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ADMIN_COOKIE, getAdminSession, signAdmin } from "@/lib/admin-auth";
import { getCloudflareD1, isD1GuardFailure } from "@/lib/cloudflare-d1";
import {
  isD1UniqueConstraintFailure,
  updateAdminSettingsOnD1,
  updateOrderStatusOnD1,
} from "@/lib/d1-store-operations";
import { prisma } from "@/lib/prisma";
import { sameOrigin } from "@/lib/request-origin";

type Resource = "categories" | "stories" | "artisans" | "orders" | "customers" | "settings";
type Context = { params: Promise<{ resource: string }> };

const optionalText = (max: number) => z.string().trim().max(max).optional().default("");
const imageUrl = z.string().trim().max(2000).refine((value) => !value || value.startsWith("/uploads/") || value.startsWith("/images/") || z.string().url().safeParse(value).success, "Enter a valid image URL.");
const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: optionalText(1000),
  image: imageUrl.optional().default(""),
  icon: optionalText(50),
  order: z.number().int().min(0).max(10000).default(0),
  showOnHomepage: z.boolean().default(true),
});
const storySchema = z.object({
  title: z.string().trim().min(2).max(160),
  excerpt: optionalText(500),
  content: z.string().trim().min(1).max(50000),
  coverImage: imageUrl.optional().default(""),
  author: optionalText(100),
  type: z.string().trim().min(2).max(80),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});
const artisanSchema = z.object({
  name: z.string().trim().min(2).max(120),
  craft: z.string().trim().min(2).max(120),
  region: optionalText(150),
  photo: imageUrl.optional().default(""),
  story: z.string().trim().min(1).max(10000),
  gallery: z.array(imageUrl).max(12).default([]),
  consent: z.boolean(),
  published: z.boolean(),
}).refine((artisan) => !artisan.published || artisan.consent, { path: ["consent"], message: "Artisan consent is required before publishing." });
const idSchema = z.object({ id: z.string().min(1) });
const statusTransitions: Record<string, string[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["PACKED", "CANCELLED", "REFUNDED"],
  PACKED: ["SHIPPED", "CANCELLED", "REFUNDED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};
const resourceSet = new Set<Resource>(["categories", "stories", "artisans", "orders", "customers", "settings"]);

async function guard(request: NextRequest, resource: string) {
  if (!resourceSet.has(resource as Resource)) return NextResponse.json({ error: "Unknown admin resource." }, { status: 404 });
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (!(await getAdminSession())) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  return null;
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function POST(request: NextRequest, context: Context) {
  const { resource } = await context.params;
  const denied = await guard(request, resource);
  if (denied) return denied;
  const body: unknown = await request.json().catch(() => null);

  if (resource === "categories") {
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Check the category details.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
    const data = parsed.data;
    try {
      const category = await prisma.category.create({ data: { ...data, image: data.image || null, icon: data.icon || null, slug: `${slugify(data.name)}-${crypto.randomUUID().slice(0, 5)}` } });
      return NextResponse.json({ category }, { status: 201 });
    } catch (error) {
      console.error("Could not create category", error);
      return NextResponse.json({ error: "Could not create category." }, { status: 500 });
    }
  }
  if (resource === "stories") {
    const parsed = storySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Check the story details.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
    const data = parsed.data;
    const slug = `${slugify(data.title)}-${crypto.randomUUID().slice(0, 5)}`;
    const story = await prisma.story.create({ data: { ...data, slug, coverImage: data.coverImage || null, excerpt: data.excerpt || null, author: data.author || null, publishedAt: data.status === "PUBLISHED" ? new Date() : null } });
    return NextResponse.json({ story }, { status: 201 });
  }
  if (resource === "artisans") {
    const parsed = artisanSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Check artisan details and consent.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
    const data = parsed.data;
    const artisan = await prisma.artisan.create({ data: { ...data, slug: `${slugify(data.name)}-${crypto.randomUUID().slice(0, 5)}`, photo: data.photo || null, region: data.region || null, gallery: JSON.stringify(data.gallery) } });
    return NextResponse.json({ artisan }, { status: 201 });
  }
  return NextResponse.json({ error: "This resource cannot be created here." }, { status: 405 });
}

export async function PUT(request: NextRequest, context: Context) {
  const { resource } = await context.params;
  const denied = await guard(request, resource);
  if (denied) return denied;
  const body: unknown = await request.json().catch(() => null);
  const parsedId = idSchema.safeParse(body);
  if (!parsedId.success) return NextResponse.json({ error: "Record ID is required." }, { status: 400 });
  const id = parsedId.data.id;

  try {
    if (resource === "categories") {
      const parsed = categorySchema.safeParse((body as { data?: unknown }).data);
      if (!parsed.success) return NextResponse.json({ error: "Check the category details.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
      const data = parsed.data;
      const category = await prisma.category.update({ where: { id }, data: { ...data, image: data.image || null, icon: data.icon || null } });
      return NextResponse.json({ category });
    }
    if (resource === "stories") {
      const parsed = storySchema.safeParse((body as { data?: unknown }).data);
      if (!parsed.success) return NextResponse.json({ error: "Check the story details.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
      const data = parsed.data;
      const story = await prisma.story.update({ where: { id }, data: { ...data, coverImage: data.coverImage || null, excerpt: data.excerpt || null, author: data.author || null, publishedAt: data.status === "PUBLISHED" ? new Date() : null } });
      return NextResponse.json({ story });
    }
    if (resource === "artisans") {
      const parsed = artisanSchema.safeParse((body as { data?: unknown }).data);
      if (!parsed.success) return NextResponse.json({ error: "Check artisan details and consent.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
      const data = parsed.data;
      const artisan = await prisma.artisan.update({ where: { id }, data: { ...data, photo: data.photo || null, region: data.region || null, gallery: JSON.stringify(data.gallery) } });
      return NextResponse.json({ artisan });
    }
    return NextResponse.json({ error: "This resource cannot be updated here." }, { status: 405 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return NextResponse.json({ error: "Record not found." }, { status: 404 });
    console.error(`Could not update ${resource}`, error);
    return NextResponse.json({ error: "Could not update this record." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  const { resource } = await context.params;
  const denied = await guard(request, resource);
  if (denied) return denied;
  const body: unknown = await request.json().catch(() => null);

  if (resource === "orders") {
    const parsed = z.object({ id: z.string().min(1), status: z.enum(["PENDING", "PAID", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]), trackingNumber: optionalText(100), courier: optionalText(100), refundNote: optionalText(1000) }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Check the order update.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
    const current = await prisma.order.findUnique({ where: { id: parsed.data.id }, include: { items: true, payment: true } });
    if (!current) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (current.status !== parsed.data.status && !(statusTransitions[current.status] ?? []).includes(parsed.data.status)) return NextResponse.json({ error: `Order cannot move from ${current.status} to ${parsed.data.status}.` }, { status: 409 });
    if (parsed.data.status === "CANCELLED" && current.payment?.provider === "COD" && current.payment.status === "PAID") {
      return NextResponse.json({ error: "This cash-on-delivery payment has been recorded. Mark the order refunded instead of cancelling it." }, { status: 409 });
    }
    if (parsed.data.status === "CANCELLED" && current.payment?.provider === "UPI_QR" && current.payment.status === "PAID") {
      return NextResponse.json({ error: "This UPI payment has been recorded. Refund it separately before marking the order refunded." }, { status: 409 });
    }
    if (parsed.data.status === "REFUNDED") {
      if (current.payment?.provider === "COD" && current.payment.status !== "PAID") {
        return NextResponse.json({ error: "Record the cash-on-delivery payment before marking this order refunded." }, { status: 409 });
      }
      if (current.payment?.provider === "UPI_QR" && current.payment.status !== "PAID") {
        return NextResponse.json({ error: "Verify and mark the UPI payment paid before recording a refund." }, { status: 409 });
      }
      if (current.payment?.provider !== "COD" && current.payment?.provider !== "UPI_QR") {
        return NextResponse.json({ error: "Refunds can only be recorded for paid COD or UPI QR orders." }, { status: 409 });
      }
    }
    const database = await getCloudflareD1();
    if (database) {
      try {
        await updateOrderStatusOnD1(database, {
          order: current,
          status: parsed.data.status,
          trackingNumber: parsed.data.trackingNumber,
          courier: parsed.data.courier,
          refundNote: parsed.data.refundNote,
        });
        const order = await prisma.order.findUnique({ where: { id: current.id }, include: { payment: true } });
        if (!order) return NextResponse.json({ error: "Order status changed. Refresh the order and try again." }, { status: 409 });
        return NextResponse.json({ order });
      } catch (error) {
        if (isD1GuardFailure(error, "order")) {
          return NextResponse.json({ error: "Order status changed. Refresh the order and try again." }, { status: 409 });
        }
        if (isD1GuardFailure(error, "payment")) {
          return NextResponse.json({ error: "Payment status changed. Refresh the order and try again." }, { status: 409 });
        }
        console.error("Could not update order", error);
        return NextResponse.json({ error: "Could not update order." }, { status: 500 });
      }
    }
    if (parsed.data.status === "REFUNDED") {
      if (current.payment?.provider === "COD") {
        if (current.payment.status !== "PAID") {
          return NextResponse.json({ error: "Record the cash-on-delivery payment before marking this order refunded." }, { status: 409 });
        }
        try {
          const order = await prisma.$transaction(async (tx) => {
            const updated = await tx.order.updateMany({
              where: { id: current.id, status: current.status },
              data: {
                status: "REFUNDED",
                trackingNumber: parsed.data.trackingNumber || null,
                courier: parsed.data.courier || null,
                refundNote: parsed.data.refundNote || null,
              },
            });
            if (!updated.count) return null;
            const payment = await tx.payment.updateMany({
              where: { orderId: current.id, provider: "COD", status: "PAID" },
              data: { status: "REFUNDED" },
            });
            if (!payment.count) throw new Error("PAYMENT_STATE_CHANGED");
            return tx.order.findUnique({ where: { id: current.id }, include: { payment: true } });
          });
          if (!order) return NextResponse.json({ error: "Order status changed. Refresh the order and try again." }, { status: 409 });
          return NextResponse.json({ order });
        } catch (error) {
          if (error instanceof Error && error.message === "PAYMENT_STATE_CHANGED") {
            return NextResponse.json({ error: "Payment status changed. Refresh the order and try again." }, { status: 409 });
          }
          console.error("Could not record cash-on-delivery refund", error);
          return NextResponse.json({ error: "Could not record refund." }, { status: 500 });
        }
      }
      if (current.payment?.provider === "UPI_QR") {
        if (current.payment.status !== "PAID") {
          return NextResponse.json({ error: "Verify and mark the UPI payment paid before recording a refund." }, { status: 409 });
        }
        try {
          const order = await prisma.$transaction(async (tx) => {
            const updated = await tx.order.updateMany({
              where: { id: current.id, status: current.status },
              data: {
                status: "REFUNDED",
                trackingNumber: parsed.data.trackingNumber || null,
                courier: parsed.data.courier || null,
                refundNote: parsed.data.refundNote || null,
              },
            });
            if (!updated.count) return null;
            const payment = await tx.payment.updateMany({
              where: { orderId: current.id, provider: "UPI_QR", status: "PAID" },
              data: { status: "REFUNDED" },
            });
            if (!payment.count) throw new Error("PAYMENT_STATE_CHANGED");
            return tx.order.findUnique({ where: { id: current.id }, include: { payment: true } });
          });
          if (!order) return NextResponse.json({ error: "Order status changed. Refresh the order and try again." }, { status: 409 });
          return NextResponse.json({ order });
        } catch (error) {
          if (error instanceof Error && error.message === "PAYMENT_STATE_CHANGED") {
            return NextResponse.json({ error: "Payment status changed. Refresh the order and try again." }, { status: 409 });
          }
          console.error("Could not record UPI refund", error);
          return NextResponse.json({ error: "Could not record refund." }, { status: 500 });
        }
      }
      return NextResponse.json({ error: "Refunds can only be recorded for paid COD or UPI QR orders." }, { status: 409 });
    }
    try {
      const order = await prisma.$transaction(async (tx) => {
        const updatedOrder = await tx.order.updateMany({
          where: { id: current.id, status: current.status },
          data: { status: parsed.data.status, trackingNumber: parsed.data.trackingNumber || null, courier: parsed.data.courier || null, refundNote: parsed.data.refundNote || null },
        });
        if (!updatedOrder.count) return null;
        if (current.payment && parsed.data.status !== current.payment.status) {
          const paymentStatus = parsed.data.status === "PAID" ? "PAID" : parsed.data.status === "CANCELLED" ? "CANCELLED" : current.payment.status;
          if (paymentStatus !== current.payment.status) await tx.payment.update({ where: { orderId: current.id }, data: { status: paymentStatus } });
        }
        if (parsed.data.status === "CANCELLED" && current.status !== "CANCELLED" && (current.payment?.provider === "COD" || (current.payment?.provider === "UPI_QR" && ["PENDING", "PROOF_SUBMITTED"].includes(current.payment.status)))) {
          for (const item of current.items) await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        }
        return tx.order.findUnique({ where: { id: current.id }, include: { payment: true } });
      });
      if (!order) return NextResponse.json({ error: "Order status changed. Refresh the order and try again." }, { status: 409 });
      return NextResponse.json({ order });
    } catch (error) {
      console.error("Could not update order", error);
      return NextResponse.json({ error: "Could not update order." }, { status: 500 });
    }
  }
  if (resource === "customers") {
    const parsed = z.object({ id: z.string().min(1), blocked: z.boolean() }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose a customer and block status." }, { status: 400 });
    const customer = await prisma.user.updateMany({ where: { id: parsed.data.id, role: "CUSTOMER" }, data: { blocked: parsed.data.blocked } });
    if (!customer.count) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    return NextResponse.json({ ok: true, blocked: parsed.data.blocked });
  }
  if (resource === "settings") {
    const parsed = z.object({
      profile: z.object({ name: z.string().trim().min(2).max(120), email: z.string().email().max(200), image: imageUrl.optional().default(""), currentPassword: z.string().optional(), newPassword: z.string().min(12).max(200).optional() }),
      settings: z.record(z.string().max(80), z.string().max(2000))
        .refine((settings) => Object.keys(settings).length <= 50, "Too many site settings were submitted."),
    }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Check your profile and site settings.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
    const session = await getAdminSession();
    if (!session) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
    const admin = await prisma.user.findUnique({ where: { email: session.email } });
    if (!admin || admin.role === "CUSTOMER" || admin.blocked) return NextResponse.json({ error: "Admin account is unavailable." }, { status: 403 });

    if (parsed.data.profile.newPassword) {
      if (!parsed.data.profile.currentPassword || !admin.password || !(await bcrypt.compare(parsed.data.profile.currentPassword, admin.password))) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }
    }
    const email = parsed.data.profile.email.toLowerCase();
    try {
      const passwordHash = parsed.data.profile.newPassword
        ? await bcrypt.hash(parsed.data.profile.newPassword, 12)
        : undefined;
      const database = await getCloudflareD1();
      if (database) {
        await updateAdminSettingsOnD1(database, {
          id: admin.id,
          name: parsed.data.profile.name,
          email,
          image: parsed.data.profile.image || null,
          passwordHash,
          settings: parsed.data.settings,
        });
      } else {
        await prisma.$transaction([
          prisma.user.update({ where: { id: admin.id }, data: { name: parsed.data.profile.name, email, image: parsed.data.profile.image || null, ...(passwordHash ? { password: passwordHash } : {}) } }),
          ...Object.entries(parsed.data.settings).map(([key, value]) => prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } })),
        ]);
      }
      const response = NextResponse.json({ ok: true });
      if (email !== session.email) response.cookies.set(ADMIN_COOKIE, signAdmin(email), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 12 });
      return response;
    } catch (error) {
      if ((error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") || isD1UniqueConstraintFailure(error)) return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
      console.error("Could not save site settings", error);
      return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
    }
  }
  return NextResponse.json({ error: "This resource does not support this update." }, { status: 405 });
}

export async function DELETE(request: NextRequest, context: Context) {
  const { resource } = await context.params;
  const denied = await guard(request, resource);
  if (denied) return denied;
  const parsed = idSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Record ID is required." }, { status: 400 });
  try {
    if (resource === "categories") {
      const category = await prisma.category.findUnique({ where: { id: parsed.data.id }, include: { _count: { select: { products: true, children: true } } } });
      if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });
      if (category._count.products || category._count.children) return NextResponse.json({ error: "Move or remove this category’s products and subcategories before deleting it." }, { status: 409 });
      await prisma.category.delete({ where: { id: parsed.data.id } });
    } else if (resource === "stories") {
      await prisma.story.delete({ where: { id: parsed.data.id } });
    } else if (resource === "artisans") {
      await prisma.artisan.delete({ where: { id: parsed.data.id } });
    } else {
      return NextResponse.json({ error: "This resource cannot be deleted here." }, { status: 405 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return NextResponse.json({ error: "Record not found." }, { status: 404 });
    console.error(`Could not delete ${resource}`, error);
    return NextResponse.json({ error: "Could not delete this record." }, { status: 500 });
  }
}
