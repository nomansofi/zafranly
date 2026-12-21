import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '../src/generated/prisma/client';

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} before bootstrapping the admin.`);
  return value;
}

const connectionString = requiredEnv('DATABASE_URL');
const adminEmail = requiredEnv('ADMIN_EMAIL');
const adminPassword = requiredEnv('ADMIN_PASSWORD');

if (!connectionString.startsWith('postgres://') && !connectionString.startsWith('postgresql://')) {
  throw new Error('Set DATABASE_URL to a PostgreSQL connection string before bootstrapping the admin.');
}
if (adminPassword.length < 16) {
  throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 16 characters before bootstrapping the admin.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const password = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { password, role: Role.ADMIN, blocked: false },
    create: { email: adminEmail, password, name: 'Zafranly Admin', role: Role.ADMIN },
  });
  console.log('The configured admin account is ready.');
}

main()
  .catch((error) => {
    console.error('Admin bootstrap failed.', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
