import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { CustomersManager, type AdminCustomer } from "@/components/customers-manager";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function CustomersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");
  const records = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    include: { orders: { select: { id: true, number: true, status: true, total: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 20 } },
  });
  const customers = records.map((customer) => ({
    id: customer.id,
    name: customer.name,
    email: customer.email,
    blocked: customer.blocked,
    createdAt: customer.createdAt.toISOString(),
    orders: customer.orders.map((order) => ({ ...order, createdAt: order.createdAt.toISOString() })),
  })) as AdminCustomer[];
  return <AdminShell active="Customers"><CustomersManager initialCustomers={customers}/></AdminShell>;
}
