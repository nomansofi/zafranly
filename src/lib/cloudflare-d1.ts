import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "@cloudflare/workers-types";

export async function getCloudflareD1() {
  if (process.env.CLOUDFLARE_WORKERS !== "true") return null;
  const { env } = await getCloudflareContext({ async: true });
  if (!env.DB) throw new Error("The Cloudflare D1 binding 'DB' is not configured.");
  return env.DB;
}

export function assertD1Change(
  database: D1Database,
  guard: "checkout" | "order" | "payment" | "product" | "profile",
) {
  return database
    .prepare(`INSERT INTO "__D1BatchGuard" ("${guard}") SELECT 'assertion' WHERE changes() <> 1`);
}

export function isD1GuardFailure(error: unknown, guard?: string) {
  if (!(error instanceof Error)) return false;
  const matchesGuard = /__D1BatchGuard\.([a-z]+)/i.exec(error.message);
  return Boolean(matchesGuard && (!guard || matchesGuard[1].toLowerCase() === guard.toLowerCase()));
}
