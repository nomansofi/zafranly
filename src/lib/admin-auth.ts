import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAdmin } from "@/lib/admin-session-token";

export const ADMIN_COOKIE = "zafranly_admin";

export { signAdmin, verifyAdmin } from "@/lib/admin-session-token";

export async function getAdminSession() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  const session = token ? verifyAdmin(token) : null;
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { email: session.email }, select: { role: true, blocked: true } });
  if (!user || user.blocked || user.role === "CUSTOMER") return null;
  return session;
}
