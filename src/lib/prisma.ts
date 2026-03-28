import { PrismaClient } from "../generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  // Limit pool to 5 connections — prevents "too many clients" on small VPS
  const pool = new Pool({ connectionString, max: 5 });
  return new PrismaClient({
    adapter: new PrismaPg(pool),
  });
}

function getPrismaClient(): PrismaClient {
  // Always use the global singleton — in both dev and production.
  // Without this, production creates a new client (and pool) per request,
  // exhausting the PostgreSQL connection limit.
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

// Lazy proxy: PrismaClient is only instantiated on first actual use,
// preventing DB connection attempts during `next build` static analysis.
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});