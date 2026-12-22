import "dotenv/config";
import { defineConfig } from "prisma/config";

const configuredDatabaseUrl = process.env.DATABASE_URL;
const localDatabaseUrl = configuredDatabaseUrl?.startsWith("file:")
  ? configuredDatabaseUrl
  : "file:./dev.db";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/d1-migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: localDatabaseUrl,
  },
});
