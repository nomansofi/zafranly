import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { SettingsManager } from "@/components/settings-manager";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function SettingsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin");
  const [admin, settings] = await Promise.all([
    prisma.user.findUnique({ where: { email: session.email }, select: { name: true, email: true, image: true } }),
    prisma.siteSetting.findMany({ orderBy: { key: "asc" }, select: { key: true, value: true } }),
  ]);
  if (!admin) redirect("/admin");
  return <AdminShell active="Settings"><SettingsManager profile={admin} initialSettings={settings}/></AdminShell>;
}
