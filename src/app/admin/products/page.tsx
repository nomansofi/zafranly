import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin-shell";
import { ProductManager, type AdminProduct, type ProductCategory } from "@/components/product-manager";
import { prisma } from "@/lib/prisma";

export default async function ProductsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: { updatedAt: "desc" },
      include: { category: { select: { name: true } }, images: { orderBy: { order: "asc" }, take: 1 } },
    }),
    prisma.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <AdminShell active="Products">
      <ProductManager
        initialProducts={products as AdminProduct[]}
        categories={categories as ProductCategory[]}
      />
    </AdminShell>
  );
}
