import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient as D1PrismaClient } from "@/generated/prisma/client";
import { PrismaClient as SqlitePrismaClient } from "@/generated/prisma-local/client";
import path from "node:path";

type StorePrismaClient = InstanceType<typeof D1PrismaClient>;
type LocalPrismaClient = InstanceType<typeof SqlitePrismaClient>;

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: LocalPrismaClient;
};

function isCloudflareRuntime() {
  return process.env.CLOUDFLARE_WORKERS === "true";
}

function getLocalClient() {
  const connectionString = process.env.DATABASE_URL ?? "file:./dev.db";
  if (!connectionString?.startsWith("file:")) {
    throw new Error("DATABASE_URL must use a file: URL for local SQLite development.");
  }

  const databaseFile = connectionString.slice("file:".length);
  const databasePath = path.isAbsolute(databaseFile)
    ? databaseFile
    : path.resolve(process.cwd(), "prisma", databaseFile);

  globalForPrisma.prisma ??= new SqlitePrismaClient({
    adapter: new PrismaBetterSqlite3({ url: `file:${databasePath}` }, { timestampFormat: "unixepoch-ms" }),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
  return globalForPrisma.prisma;
}

async function withClient<T>(operation: (client: object) => Promise<T>): Promise<T> {
  if (!isCloudflareRuntime()) return operation(getLocalClient());

  const { env } = await getCloudflareContext({ async: true });
  const client = new D1PrismaClient({
    adapter: new PrismaD1(env.DB),
    log: ["error"],
  });

  try {
    return await operation(client);
  } finally {
    await client.$disconnect();
  }
}

export const prisma = new Proxy({} as StorePrismaClient, {
  get(_target, property) {
    if (typeof property === "symbol") return undefined;

    if (property.startsWith("$")) {
      return (...args: unknown[]) =>
        withClient(async (client) => {
          const method = Reflect.get(client, property);
          if (typeof method !== "function") return method;
          return Reflect.apply(method, client, args);
        });
    }

    return new Proxy(
      {},
      {
        get(_delegate, method) {
          if (typeof method === "symbol") return undefined;
          return (...args: unknown[]) =>
            withClient(async (client) => {
              const delegate = Reflect.get(client, property);
              const operation = Reflect.get(delegate, method);
              if (typeof operation !== "function") return operation;
              return Reflect.apply(operation, delegate, args);
            });
        },
      },
    );
  },
});
