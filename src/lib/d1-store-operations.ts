import type { D1Database } from "@cloudflare/workers-types";
import { assertD1Change } from "@/lib/cloudflare-d1";

type CheckoutProduct = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

type CheckoutInput = {
  orderId: string;
  number: string;
  userId: string;
  subtotal: number;
  addressJson: string;
  address: {
    name: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    pincode: string;
  };
  paymentMethod: string;
  products: CheckoutProduct[];
};

export async function createOrderOnD1(database: D1Database, input: CheckoutInput) {
  const stockChecks = input.products
    .map(() => `EXISTS (SELECT 1 FROM "Product" WHERE "id" = ? AND "status" = 'PUBLISHED' AND "stock" >= ? AND "price" = ?)`)
    .join(" AND ");
  const statements = [
    database
      .prepare(`
        INSERT INTO "Order" ("id", "number", "userId", "status", "subtotal", "shipping", "tax", "discount", "total", "addressJson")
        SELECT ?, ?, ?, 'PENDING', ?, 0, 0, 0, ?, ?
        WHERE ${stockChecks}
      `)
      .bind(
        input.orderId,
        input.number,
        input.userId,
        input.subtotal,
        input.subtotal,
        input.addressJson,
        ...input.products.flatMap((product) => [product.id, product.quantity, product.price]),
      ),
    assertD1Change(database, "checkout"),
    ...input.products.flatMap((product) => [
      database
        .prepare(`UPDATE "Product" SET "stock" = "stock" - ? WHERE "id" = ?`)
        .bind(product.quantity, product.id),
      database
        .prepare(`INSERT INTO "OrderItem" ("id", "orderId", "productId", "name", "price", "quantity") VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(crypto.randomUUID(), input.orderId, product.id, product.name, product.price, product.quantity),
    ]),
    database
      .prepare(`INSERT INTO "Payment" ("id", "orderId", "provider", "status", "amount") VALUES (?, ?, ?, 'PENDING', ?)`)
      .bind(crypto.randomUUID(), input.orderId, input.paymentMethod, input.subtotal),
    database
      .prepare(`
        INSERT INTO "Address" ("id", "userId", "name", "phone", "line1", "line2", "city", "state", "pincode", "isDefault")
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
      `)
      .bind(
        crypto.randomUUID(),
        input.userId,
        input.address.name,
        input.address.phone,
        input.address.line1,
        input.address.line2 || null,
        input.address.city,
        input.address.state,
        input.address.pincode,
      ),
  ];

  await database.batch(statements);
  return { id: input.orderId, number: input.number, total: input.subtotal };
}

type ProductWriteInput = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  shortDescription: string | null;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  weight: string | null;
  origin: string | null;
  originVerified: boolean;
  status: string;
  featured: boolean;
  bestseller: boolean;
  imageUrls: string[];
};

export async function createProductOnD1(database: D1Database, product: ProductWriteInput) {
  const statements = [
    database
      .prepare(`
        INSERT INTO "Product" (
          "id", "name", "slug", "sku", "categoryId", "shortDescription", "description",
          "price", "compareAtPrice", "stock", "weight", "origin", "originVerified",
          "status", "featured", "bestseller", "updatedAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `)
      .bind(
        product.id,
        product.name,
        product.slug,
        product.sku,
        product.categoryId,
        product.shortDescription,
        product.description,
        product.price,
        product.compareAtPrice,
        product.stock,
        product.weight,
        product.origin,
        product.originVerified,
        product.status,
        product.featured,
        product.bestseller,
      ),
    ...product.imageUrls.map((url, order) =>
      database
        .prepare(`INSERT INTO "ProductImage" ("id", "productId", "url", "alt", "order") VALUES (?, ?, ?, ?, ?)`)
        .bind(crypto.randomUUID(), product.id, url, product.name, order),
    ),
  ];
  await database.batch(statements);
}

export async function updateProductOnD1(database: D1Database, productId: string, product: ProductWriteInput) {
  const assignments = [
    `"name" = ?`,
    ...(product.sku ? [`"sku" = ?`] : []),
    `"categoryId" = ?`,
    `"shortDescription" = ?`,
    `"description" = ?`,
    `"price" = ?`,
    `"compareAtPrice" = ?`,
    `"stock" = ?`,
    `"weight" = ?`,
    `"origin" = ?`,
    `"originVerified" = ?`,
    `"status" = ?`,
    `"featured" = ?`,
    `"bestseller" = ?`,
    `"updatedAt" = CURRENT_TIMESTAMP`,
  ];
  const values = [
    product.name,
    ...(product.sku ? [product.sku] : []),
    product.categoryId,
    product.shortDescription,
    product.description,
    product.price,
    product.compareAtPrice,
    product.stock,
    product.weight,
    product.origin,
    product.originVerified,
    product.status,
    product.featured,
    product.bestseller,
    productId,
  ];
  const statements = [
    database.prepare(`UPDATE "Product" SET ${assignments.join(", ")} WHERE "id" = ?`).bind(...values),
    assertD1Change(database, "product"),
    database.prepare(`DELETE FROM "ProductImage" WHERE "productId" = ?`).bind(productId),
    ...product.imageUrls.map((url, order) =>
      database
        .prepare(`INSERT INTO "ProductImage" ("id", "productId", "url", "alt", "order") VALUES (?, ?, ?, ?, ?)`)
        .bind(crypto.randomUUID(), productId, url, product.name, order),
    ),
  ];
  await database.batch(statements);
}

export async function submitPaymentProofOnD1(
  database: D1Database,
  input: { orderId: string; userId: string; key: string; mime: string },
) {
  await database.batch([
    database
      .prepare(`
        UPDATE "Payment" SET "status" = 'PROOF_SUBMITTED'
        WHERE "orderId" = ? AND "provider" = 'UPI_QR' AND "status" IN ('PENDING', 'PROOF_SUBMITTED')
      `)
      .bind(input.orderId),
    assertD1Change(database, "payment"),
    database
      .prepare(`
        INSERT INTO "AuditLog" ("id", "userId", "action", "entity", "entityId", "metadata")
        VALUES (?, ?, 'PAYMENT_PROOF_SUBMITTED', 'ORDER', ?, ?)
      `)
      .bind(crypto.randomUUID(), input.userId, input.orderId, JSON.stringify({ key: input.key, mime: input.mime })),
  ]);
}

type OrderStatusInput = {
  order: {
    id: string;
    status: string;
    items: Array<{ productId: string; quantity: number }>;
    payment: { provider: string; status: string } | null;
  };
  status: string;
  trackingNumber: string;
  courier: string;
  refundNote: string;
};

export async function updateOrderStatusOnD1(database: D1Database, input: OrderStatusInput) {
  const statements = [
    database
      .prepare(`
        UPDATE "Order"
        SET "status" = ?, "trackingNumber" = ?, "courier" = ?, "refundNote" = ?
        WHERE "id" = ? AND "status" = ?
      `)
      .bind(
        input.status,
        input.trackingNumber || null,
        input.courier || null,
        input.refundNote || null,
        input.order.id,
        input.order.status,
      ),
    assertD1Change(database, "order"),
  ];

  let nextPaymentStatus: string | null = null;
  if (input.order.payment && input.status === "REFUNDED") {
    nextPaymentStatus = "REFUNDED";
  } else if (input.order.payment && input.status === "PAID") {
    nextPaymentStatus = "PAID";
  } else if (input.order.payment && input.status === "CANCELLED") {
    nextPaymentStatus = "CANCELLED";
  }

  if (input.order.payment && nextPaymentStatus && nextPaymentStatus !== input.order.payment.status) {
    statements.push(
      database
        .prepare(`UPDATE "Payment" SET "status" = ? WHERE "orderId" = ? AND "provider" = ? AND "status" = ?`)
        .bind(nextPaymentStatus, input.order.id, input.order.payment.provider, input.order.payment.status),
      assertD1Change(database, "payment"),
    );
  }

  const restoreStock =
    input.status === "CANCELLED" &&
    input.order.status !== "CANCELLED" &&
    (input.order.payment?.provider === "COD" ||
      (input.order.payment?.provider === "UPI_QR" &&
        ["PENDING", "PROOF_SUBMITTED"].includes(input.order.payment.status)));
  if (restoreStock) {
    statements.push(
      ...input.order.items.map((item) =>
        database
          .prepare(`UPDATE "Product" SET "stock" = "stock" + ? WHERE "id" = ?`)
          .bind(item.quantity, item.productId),
      ),
    );
  }

  await database.batch(statements);
}

export async function updateAdminSettingsOnD1(
  database: D1Database,
  input: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    passwordHash?: string;
    settings: Record<string, string>;
  },
) {
  const assignments = [`"name" = ?`, `"email" = ?`, `"image" = ?`];
  const values: Array<string | null> = [input.name, input.email, input.image];
  if (input.passwordHash) {
    assignments.push(`"password" = ?`);
    values.push(input.passwordHash);
  }
  values.push(input.id);

  const statements = [
    database.prepare(`UPDATE "User" SET ${assignments.join(", ")} WHERE "id" = ?`).bind(...values),
    assertD1Change(database, "profile"),
    ...Object.entries(input.settings).map(([key, value]) =>
      database
        .prepare(`
          INSERT INTO "SiteSetting" ("id", "key", "value") VALUES (?, ?, ?)
          ON CONFLICT ("key") DO UPDATE SET "value" = excluded."value"
        `)
        .bind(crypto.randomUUID(), key, value),
    ),
  ];
  await database.batch(statements);
}

export function isD1UniqueConstraintFailure(error: unknown) {
  return error instanceof Error && /UNIQUE constraint failed/i.test(error.message);
}
