import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin-auth";
import { getCloudflareD1, isD1GuardFailure } from "@/lib/cloudflare-d1";
import { createProductOnD1, isD1UniqueConstraintFailure, updateProductOnD1 } from "@/lib/d1-store-operations";
import { prisma } from "@/lib/prisma";
import { sameOrigin } from "@/lib/request-origin";

const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  sku: z.string().trim().max(80).optional().default(""),
  categoryId: z.string().min(1),
  shortDescription: z.string().trim().max(300).optional().default(""),
  description: z.string().trim().max(10000).optional().default(""),
  price: z.number().int().min(0).max(100000000),
  compareAtPrice: z.number().int().min(0).max(100000000).nullable().optional(),
  stock: z.number().int().min(0).max(10000000),
  weight: z.string().trim().max(80).optional().default(""),
  origin: z.string().trim().max(150).optional().default(""),
  originVerified: z.boolean().default(false),
  imageUrls: z.array(z.string().trim().url().max(2000)).max(10).default([]),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  featured: z.boolean().default(false),
  bestseller: z.boolean().default(false),
}).refine((product) => product.compareAtPrice === null || product.compareAtPrice === undefined || product.compareAtPrice > product.price, {
  path: ["compareAtPrice"],
  message: "Compare-at price must be greater than the selling price.",
});

function isSameOrigin(request: NextRequest) {
  return sameOrigin(request);
}

function makeSlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

async function requireAdmin(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (!(await getAdminSession())) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  return null;
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check the product details and try again.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });

  const data = parsed.data;
  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });

  const baseSlug = makeSlug(data.name) || "product";
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
  const sku = data.sku || `ZAF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  try {
    const database = await getCloudflareD1();
    let product;
    if (database) {
      const id = crypto.randomUUID();
      await createProductOnD1(database, {
        id,
        name: data.name,
        slug,
        sku,
        categoryId: data.categoryId,
        shortDescription: data.shortDescription || null,
        description: data.description || null,
        price: data.price,
        compareAtPrice: data.compareAtPrice ?? null,
        stock: data.stock,
        weight: data.weight || null,
        origin: data.origin || null,
        originVerified: data.originVerified,
        status: data.status,
        featured: data.featured,
        bestseller: data.bestseller,
        imageUrls: data.imageUrls,
      });
      product = await prisma.product.findUnique({
        where: { id },
        include: { category: { select: { name: true } }, images: { orderBy: { order: "asc" } } },
      });
      if (!product) throw new Error("Created product could not be loaded.");
    } else {
      product = await prisma.product.create({
        data: {
          name: data.name,
          slug,
          sku,
          categoryId: data.categoryId,
          shortDescription: data.shortDescription || null,
          description: data.description || null,
          price: data.price,
          compareAtPrice: data.compareAtPrice ?? null,
          stock: data.stock,
          weight: data.weight || null,
          origin: data.origin || null,
          originVerified: data.originVerified,
          status: data.status,
          featured: data.featured,
          bestseller: data.bestseller,
          images: { create: data.imageUrls.map((url, order) => ({ url, alt: data.name, order })) },
        },
        include: { category: { select: { name: true } }, images: { orderBy: { order: "asc" } } },
      });
    }
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if ((error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") || isD1UniqueConstraintFailure(error)) {
      return NextResponse.json({ error: "That SKU is already in use. Enter a different SKU." }, { status: 409 });
    }
    console.error("Failed to create product", error);
    return NextResponse.json({ error: "Product could not be saved. Please try again." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const id = z.string().min(1).safeParse(body?.id);
  const parsed = productSchema.safeParse(body?.product);
  if (!id.success || !parsed.success) {
    return NextResponse.json({ error: "Check the product details and try again.", fields: parsed.success ? undefined : parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const data = parsed.data;
  if (!(await prisma.category.findUnique({ where: { id: data.categoryId }, select: { id: true } }))) {
    return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });
  }

  try {
    const database = await getCloudflareD1();
    let product;
    if (database) {
      await updateProductOnD1(database, id.data, {
        id: id.data,
        name: data.name,
        slug: "",
        sku: data.sku,
        categoryId: data.categoryId,
        shortDescription: data.shortDescription || null,
        description: data.description || null,
        price: data.price,
        compareAtPrice: data.compareAtPrice ?? null,
        stock: data.stock,
        weight: data.weight || null,
        origin: data.origin || null,
        originVerified: data.originVerified,
        status: data.status,
        featured: data.featured,
        bestseller: data.bestseller,
        imageUrls: data.imageUrls,
      });
      product = await prisma.product.findUnique({
        where: { id: id.data },
        include: { category: { select: { name: true } }, images: { orderBy: { order: "asc" } } },
      });
      if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    } else {
      product = await prisma.$transaction(async (tx) => {
        await tx.productImage.deleteMany({ where: { productId: id.data } });
        return tx.product.update({
          where: { id: id.data },
          data: {
            name: data.name,
            sku: data.sku || undefined,
            categoryId: data.categoryId,
            shortDescription: data.shortDescription || null,
            description: data.description || null,
            price: data.price,
            compareAtPrice: data.compareAtPrice ?? null,
            stock: data.stock,
            weight: data.weight || null,
            origin: data.origin || null,
            originVerified: data.originVerified,
            status: data.status,
            featured: data.featured,
            bestseller: data.bestseller,
            images: { create: data.imageUrls.map((url, order) => ({ url, alt: data.name, order })) },
          },
          include: { category: { select: { name: true } }, images: { orderBy: { order: "asc" } } },
        });
      });
    }
    return NextResponse.json({ product });
  } catch (error) {
    if ((error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") || isD1GuardFailure(error, "product")) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    if ((error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") || isD1UniqueConstraintFailure(error)) {
      return NextResponse.json({ error: "That SKU is already in use. Enter a different SKU." }, { status: 409 });
    }
    console.error("Failed to update product", error);
    return NextResponse.json({ error: "Product could not be updated. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = z.object({ id: z.string().min(1) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Product ID is required." }, { status: 400 });

  try {
    await prisma.product.delete({ where: { id: parsed.data.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    console.error("Failed to delete product", error);
    return NextResponse.json({ error: "Product could not be deleted. It may be part of an order." }, { status: 409 });
  }
}
