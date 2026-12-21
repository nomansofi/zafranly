import { createHmac, timingSafeEqual } from "node:crypto";

function getAdminSecret() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (secret) return secret;
  return process.env.NODE_ENV === "production" ? null : "development-only-secret";
}

export function signAdmin(email: string) {
  const secret = getAdminSecret();
  if (!secret) throw new Error("NEXTAUTH_SECRET must be configured for production admin sessions.");
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 12 * 60 * 60 * 1000 })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdmin(token: string) {
  const secret = getAdminSecret();
  if (!secret) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!Number.isFinite(data.exp) || data.exp <= Date.now()) return null;
    return data as { email: string; exp: number };
  } catch { return null; }
}
