import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { unlink, writeFile } from 'node:fs/promises';

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} before bootstrapping the admin.`);
  return value;
}

const adminEmail = requiredEnv('ADMIN_EMAIL').trim().toLowerCase();
const adminPassword = requiredEnv('ADMIN_PASSWORD');

if (adminPassword.length < 16) {
  throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 16 characters before bootstrapping the admin.');
}

async function main() {
  const password = await bcrypt.hash(adminPassword, 12);
  const sql = `
    INSERT INTO "User" ("id", "email", "password", "name", "role", "blocked")
    VALUES ('${randomUUID()}', '${escapeSql(adminEmail)}', '${password}', 'Zafranly Admin', 'ADMIN', 0)
    ON CONFLICT ("email") DO UPDATE
    SET "password" = excluded."password", "role" = 'ADMIN', "blocked" = 0;
  `;
  const sqlFile = path.join(tmpdir(), `zafranly-admin-${randomUUID()}.sql`);
  await writeFile(sqlFile, sql, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
  try {
    execFileSync('npx', ['wrangler', 'd1', 'execute', 'zafranly-db', '--remote', `--file=${sqlFile}`], {
      stdio: 'inherit',
    });
    console.log('The configured Cloudflare D1 admin account is ready.');
  } finally {
    await unlink(sqlFile);
  }
}

function escapeSql(value: string) {
  return value.replaceAll("'", "''");
}

main()
  .catch((error) => {
    console.error('Admin bootstrap failed.', error);
    process.exitCode = 1;
  });
