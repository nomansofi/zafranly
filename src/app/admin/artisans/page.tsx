import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { ContentManager } from "@/components/content-manager";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function ArtisansPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");
  const records = await prisma.artisan.findMany({ orderBy: { name: "asc" } });
  const artisans = records.map((artisan) => {
    let gallery: string[] = [];
    try { gallery = JSON.parse(artisan.gallery) as string[]; } catch { gallery = []; }
    return { ...artisan, gallery: gallery.join("\n") };
  });
  return <AdminShell active="Artisans"><ContentManager kind="artisans" initialRows={artisans}/></AdminShell>;
}
