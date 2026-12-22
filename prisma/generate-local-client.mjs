import { execFileSync } from "node:child_process";
import { readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const sourcePath = path.join(root, "prisma", "schema.prisma");
const localSchemaPath = path.join(root, "prisma", "schema.local.prisma");
const source = await readFile(sourcePath, "utf8");
const replacements = [
  ['output   = "../src/generated/prisma"', 'output   = "../src/generated/prisma-local"'],
  ['runtime  = "cloudflare"', 'runtime  = "nodejs"'],
];

let localSchema = source;
if (!localSchema.includes('provider = "sqlite"')) {
  throw new Error("Could not prepare the local Prisma client: expected a SQLite datasource.");
}
for (const [original, replacement] of replacements) {
  if (!localSchema.includes(original)) {
    throw new Error(`Could not prepare the local Prisma client: missing schema setting ${original}.`);
  }
  localSchema = localSchema.replace(original, replacement);
}

await writeFile(localSchemaPath, localSchema);
try {
  execFileSync("npx", ["prisma", "generate", "--schema", "prisma/schema.local.prisma"], { cwd: root, stdio: "inherit" });
} finally {
  await unlink(localSchemaPath);
}
