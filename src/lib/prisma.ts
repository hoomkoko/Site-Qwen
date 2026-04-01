import { PrismaClient } from "../generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  // Explicit pool configuration to prevent hanging connections.
  // Without connectionTimeoutMillis, pg waits forever when DB is briefly
  // unavailable, causing requests to hang indefinitely.
  const pool = new Pool({
    connectionString,
    max: 10,                      // max concurrent connections
    idleTimeoutMillis: 30_000,    // release idle connections after 30s
    connectionTimeoutMillis: 5_000, // fail fast instead of hanging forever
    allowExitOnIdle: false,       // keep pool alive between requests
  });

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