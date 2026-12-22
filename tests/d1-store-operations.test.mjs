import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { getPlatformProxy } from "wrangler";
import {
  createOrderOnD1,
  createProductOnD1,
  submitPaymentProofOnD1,
  updateAdminSettingsOnD1,
  updateOrderStatusOnD1,
  updateProductOnD1,
} from "../src/lib/d1-store-operations.ts";
import { isD1GuardFailure } from "../src/lib/cloudflare-d1.ts";

let platform;
let database;
const ids = {
  user: "d1-test-user",
  category: "d1-test-category",
  product: "d1-test-product",
  order: "d1-test-order",
  failedOrder: "d1-test-failed-order",
  upiOrder: "d1-test-upi-order",
};

const first = (sql, ...values) => database.prepare(sql).bind(...values).first();

before(async () => {
  platform = await getPlatformProxy({
    configPath: "wrangler.jsonc",
    envFiles: [],
    remoteBindings: false,
    persist: false,
  });
  database = platform.env.DB;
  const migrationDirectory = new URL("../prisma/d1-migrations/", import.meta.url);
  const migrations = (await readdir(migrationDirectory)).filter((file) => file.endsWith(".sql")).sort();
  for (const file of migrations) {
    const migration = (await readFile(new URL(file, migrationDirectory), "utf8")).replace(/^\s*--.*$/gm, "");
    for (const statement of migration.split(";").map((sql) => sql.trim()).filter(Boolean)) {
      await database.prepare(statement).run();
    }
  }
});

after(async () => {
  await platform?.dispose();
});

test("D1 checkout, payment, product and admin writes remain atomic", async () => {
  await database.batch([
    database
      .prepare(`INSERT INTO "User" ("id", "email", "name", "role", "blocked") VALUES (?, ?, ?, ?, 0)`)
      .bind(ids.user, "d1-test@example.invalid", "D1 Test", "CUSTOMER"),
    database
      .prepare(`INSERT INTO "Category" ("id", "name", "slug") VALUES (?, ?, ?)`)
      .bind(ids.category, "D1 Test", "d1-test-category"),
  ]);
  await createProductOnD1(database, {
    id: ids.product,
    name: "Test Product",
    slug: "d1-test-product",
    sku: "D1-TEST-001",
    categoryId: ids.category,
    shortDescription: null,
    description: null,
    price: 100,
    compareAtPrice: null,
    stock: 5,
    weight: null,
    origin: null,
    originVerified: false,
    status: "PUBLISHED",
    featured: false,
    bestseller: false,
    imageUrls: ["/images/test.jpg"],
  });

  const address = {
    name: "Test User",
    phone: "1234567890",
    line1: "Test Street",
    line2: "",
    city: "Srinagar",
    state: "Jammu and Kashmir",
    pincode: "190001",
  };
  await createOrderOnD1(database, {
    orderId: ids.order,
    number: "ZAF-D1-TEST",
    userId: ids.user,
    subtotal: 300,
    addressJson: JSON.stringify(address),
    address,
    paymentMethod: "COD",
    products: [{ id: ids.product, name: "Test Product", price: 100, quantity: 3 }],
  });
  assert.equal((await first(`SELECT "stock" FROM "Product" WHERE "id" = ?`, ids.product)).stock, 2);
  assert.equal((await first(`SELECT COUNT(*) AS "count" FROM "OrderItem" WHERE "orderId" = ?`, ids.order)).count, 1);

  await assert.rejects(
    createOrderOnD1(database, {
      orderId: ids.failedOrder,
      number: "ZAF-D1-FAIL",
      userId: ids.user,
      subtotal: 900,
      addressJson: JSON.stringify(address),
      address,
      paymentMethod: "COD",
      products: [{ id: ids.product, name: "Test Product", price: 100, quantity: 9 }],
    }),
    (error) => isD1GuardFailure(error, "checkout"),
  );
  assert.equal((await first(`SELECT "stock" FROM "Product" WHERE "id" = ?`, ids.product)).stock, 2);
  assert.equal((await first(`SELECT COUNT(*) AS "count" FROM "Order" WHERE "id" = ?`, ids.failedOrder)).count, 0);

  await updateOrderStatusOnD1(database, {
    order: {
      id: ids.order,
      status: "PENDING",
      items: [{ productId: ids.product, quantity: 3 }],
      payment: { provider: "COD", status: "PENDING" },
    },
    status: "CANCELLED",
    trackingNumber: "",
    courier: "",
    refundNote: "",
  });
  assert.equal((await first(`SELECT "stock" FROM "Product" WHERE "id" = ?`, ids.product)).stock, 5);
  assert.equal((await first(`SELECT "status" FROM "Payment" WHERE "orderId" = ?`, ids.order)).status, "CANCELLED");
  await assert.rejects(
    updateOrderStatusOnD1(database, {
      order: {
        id: ids.order,
        status: "PENDING",
        items: [{ productId: ids.product, quantity: 3 }],
        payment: { provider: "COD", status: "PENDING" },
      },
      status: "PACKED",
      trackingNumber: "",
      courier: "",
      refundNote: "",
    }),
    (error) => isD1GuardFailure(error, "order"),
  );
  assert.equal((await first(`SELECT "stock" FROM "Product" WHERE "id" = ?`, ids.product)).stock, 5);

  await updateProductOnD1(database, ids.product, {
    id: ids.product,
    name: "Updated Product",
    slug: "",
    sku: "",
    categoryId: ids.category,
    shortDescription: null,
    description: null,
    price: 120,
    compareAtPrice: null,
    stock: 4,
    weight: null,
    origin: null,
    originVerified: false,
    status: "PUBLISHED",
    featured: true,
    bestseller: false,
    imageUrls: ["/images/updated.jpg"],
  });
  assert.equal((await first(`SELECT "price" FROM "Product" WHERE "id" = ?`, ids.product)).price, 120);
  assert.equal((await first(`SELECT "url" FROM "ProductImage" WHERE "productId" = ?`, ids.product)).url, "/images/updated.jpg");

  await createOrderOnD1(database, {
    orderId: ids.upiOrder,
    number: "ZAF-D1-UPI",
    userId: ids.user,
    subtotal: 120,
    addressJson: JSON.stringify(address),
    address,
    paymentMethod: "UPI_QR",
    products: [{ id: ids.product, name: "Updated Product", price: 120, quantity: 1 }],
  });
  await submitPaymentProofOnD1(database, {
    orderId: ids.upiOrder,
    userId: ids.user,
    key: "payment-proofs/d1-test.jpg",
    mime: "image/jpeg",
  });
  assert.equal((await first(`SELECT "status" FROM "Payment" WHERE "orderId" = ?`, ids.upiOrder)).status, "PROOF_SUBMITTED");
  assert.equal((await first(`SELECT COUNT(*) AS "count" FROM "AuditLog" WHERE "entityId" = ?`, ids.upiOrder)).count, 1);

  await updateAdminSettingsOnD1(database, {
    id: ids.user,
    name: "D1 Admin",
    email: "d1-admin@example.invalid",
    image: null,
    settings: { testSetting: "ready" },
  });
  assert.equal((await first(`SELECT "name" FROM "User" WHERE "id" = ?`, ids.user)).name, "D1 Admin");
  assert.equal((await first(`SELECT "value" FROM "SiteSetting" WHERE "key" = ?`, "testSetting")).value, "ready");
});
