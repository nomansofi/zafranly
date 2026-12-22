import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { getCloudflareD1, isD1GuardFailure } from "@/lib/cloudflare-d1";
import { submitPaymentProofOnD1 } from "@/lib/d1-store-operations";
import { deletePaymentProof, storePaymentProof } from "@/lib/private-payment-proofs";
import { prisma } from "@/lib/prisma";
import { sameOrigin } from "@/lib/request-origin";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const imageTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", signature: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ["image/webp", { extension: "webp", signature: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" }],
]);

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const customer = await getCustomerSession();
  if (!customer) return NextResponse.json({ error: "Sign in to upload payment proof." }, { status: 401 });

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id }, include: { payment: true } });
  if (!order || order.userId !== customer.id) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status !== "PENDING" || order.payment?.provider !== "UPI_QR" || !["PENDING", "PROOF_SUBMITTED"].includes(order.payment.status)) {
    return NextResponse.json({ error: "Payment proof can no longer be submitted for this order." }, { status: 409 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  if (file.size === 0 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "Payment proof images must be smaller than 5 MB." }, { status: 400 });

  const type = imageTypes.get(file.type);
  if (!type) return NextResponse.json({ error: "Use a JPEG, PNG, or WebP payment proof image." }, { status: 415 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!type.signature(bytes)) return NextResponse.json({ error: "The file contents do not match its image format." }, { status: 415 });

  const key = `payment-proofs/${randomUUID()}.${type.extension}`;
  try {
    await storePaymentProof(key, bytes, file.type);
    const database = await getCloudflareD1();
    if (database) {
      await submitPaymentProofOnD1(database, { orderId: order.id, userId: customer.id, key, mime: file.type });
    } else {
      await prisma.$transaction(async (tx) => {
        const updated = await tx.payment.updateMany({
          where: { orderId: order.id, provider: "UPI_QR", status: { in: ["PENDING", "PROOF_SUBMITTED"] } },
          data: { status: "PROOF_SUBMITTED" },
        });
        if (!updated.count) throw new Error("PAYMENT_STATE_CHANGED");
        await tx.auditLog.create({
          data: {
            action: "PAYMENT_PROOF_SUBMITTED",
            entity: "ORDER",
            entityId: order.id,
            userId: customer.id,
            metadata: JSON.stringify({ key, mime: file.type }),
          },
        });
      });
    }
    return NextResponse.json({ submitted: true });
  } catch (error) {
    try {
      await deletePaymentProof(key);
    } catch (cleanupError) {
      console.error("Could not clean up an unlinked payment proof", cleanupError);
    }
    if ((error instanceof Error && error.message === "PAYMENT_STATE_CHANGED") || isD1GuardFailure(error, "payment")) {
      return NextResponse.json({ error: "The payment status changed. Refresh your order and try again." }, { status: 409 });
    }
    console.error("Could not save payment proof", error);
    return NextResponse.json({ error: "Could not upload payment proof. Please try again." }, { status: 500 });
  }
}
