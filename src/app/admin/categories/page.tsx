import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { ContentManager } from "@/components/content-manager";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function CategoriesPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");
  const categories = await prisma.category.findMany({ orderBy: { order: "asc" } });
  return <AdminShell active="Categories"><ContentManager kind="categories" initialRows={categories}/></AdminShell>;
}
