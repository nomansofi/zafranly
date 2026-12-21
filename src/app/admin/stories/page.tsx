import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { ContentManager } from "@/components/content-manager";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function StoriesPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");
  const stories = await prisma.story.findMany({ orderBy: { publishedAt: "desc" } });
  return <AdminShell active="Stories"><ContentManager kind="stories" initialRows={stories}/></AdminShell>;
}
