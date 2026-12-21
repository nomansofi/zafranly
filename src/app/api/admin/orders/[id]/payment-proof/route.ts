import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { readPaymentProof } from "@/lib/private-payment-proofs";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  const { id } = await context.params;
  const proof = await prisma.auditLog.findFirst({
    where: { action: "PAYMENT_PROOF_SUBMITTED", entity: "ORDER", entityId: id },
    orderBy: { createdAt: "desc" },
    select: { metadata: true },
  });
  if (!proof?.metadata) return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });

  let details: { key?: unknown; mime?: unknown };
  try {
    details = JSON.parse(proof.metadata) as { key?: unknown; mime?: unknown };
  } catch {
    console.error("Invalid payment proof metadata", { orderId: id });
    return NextResponse.json({ error: "Payment proof is unavailable." }, { status: 500 });
  }
  if (typeof details.key !== "string" || typeof details.mime !== "string") {
    console.error("Incomplete payment proof metadata", { orderId: id });
    return NextResponse.json({ error: "Payment proof is unavailable." }, { status: 500 });
  }
  try {
    const image = await readPaymentProof(details.key);
    if (!image) return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });
    return new Response(image.body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": image.mime,
        "Content-Disposition": "inline; filename=\"payment-proof\"",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Could not read payment proof", { orderId: id, error });
    return NextResponse.json({ error: "Payment proof is unavailable." }, { status: 500 });
  }
}
