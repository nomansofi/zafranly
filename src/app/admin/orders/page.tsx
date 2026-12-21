import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { OrdersManager, type AdminOrder } from "@/components/orders-manager";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function OrdersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");
  const records = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
      items: { select: { id: true, name: true, price: true, quantity: true } },
      payment: { select: { provider: true, status: true } },
    },
  });
  const proofLogs = records.length ? await prisma.auditLog.findMany({
    where: { action: "PAYMENT_PROOF_SUBMITTED", entity: "ORDER", entityId: { in: records.map(({ id }) => id) } },
    orderBy: { createdAt: "desc" },
    select: { entityId: true },
  }) : [];
  const ordersWithProof = new Set(proofLogs.map(({ entityId }) => entityId));
  const orders = records.map((order) => ({
    ...order,
    paymentProofUrl: ordersWithProof.has(order.id) ? `/api/admin/orders/${encodeURIComponent(order.id)}/payment-proof` : null,
    createdAt: order.createdAt.toISOString(),
  })) as AdminOrder[];
  return <AdminShell active="Orders"><OrdersManager initialOrders={orders}/></AdminShell>;
}
