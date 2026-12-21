import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const CUSTOMER_COOKIE = "zafranly_customer";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

function secret() {
  const value = process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error("NEXTAUTH_SECRET must be configured for customer sessions.");
  return value;
}

export function signCustomer(userId: string) {
  const payload = Buffer.from(JSON.stringify({ userId, exp: Date.now() + SESSION_TTL_SECONDS * 1000 })).toString("base64url");
  return `${payload}.${createHmac("sha256", secret()).update(payload).digest("base64url")}`;
}

function verifyCustomer(token: string) {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null;
  try {
    const data: unknown = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!data || typeof data !== "object" || !("userId" in data) || !("exp" in data)) return null;
    const session = data as { userId: unknown; exp: unknown };
    if (typeof session.userId !== "string" || typeof session.exp !== "number" || session.exp <= Date.now()) return null;
    return session.userId;
  } catch {
    return null;
  }
}

export async function getCustomerSession() {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  const userId = token ? verifyCustomer(token) : null;
  if (!userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, blocked: true },
  });
  return user && user.role === "CUSTOMER" && !user.blocked ? user : null;
}
