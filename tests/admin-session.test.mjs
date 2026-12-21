import test from "node:test";
import assert from "node:assert/strict";
import { signAdmin, verifyAdmin } from "../src/lib/admin-session-token.ts";

test("production admin sessions fail closed when the signing secret is missing", () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousSecret = process.env.NEXTAUTH_SECRET;
  try {
    process.env.NODE_ENV = "production";
    delete process.env.NEXTAUTH_SECRET;
    assert.throws(() => signAdmin("admin@example.com"), /NEXTAUTH_SECRET must be configured/);
    assert.equal(verifyAdmin("invalid.token"), null);
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    if (previousSecret === undefined) delete process.env.NEXTAUTH_SECRET;
    else process.env.NEXTAUTH_SECRET = previousSecret;
  }
});
