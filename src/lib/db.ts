import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

// In development the client is cached on globalThis to survive hot reloads.
// The cache is keyed by the model list so a schema change (new tables) never
// leaves a stale client behind.
const schemaKey = Object.values(Prisma.ModelName).join(",");
const g = globalThis as unknown as { prisma?: PrismaClient; prismaKey?: string };

const create = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: env().DATABASE_URL }) });

export const db = g.prisma && g.prismaKey === schemaKey ? g.prisma : create();

if (process.env.NODE_ENV !== "production") {
  g.prisma = db;
  g.prismaKey = schemaKey;
}
