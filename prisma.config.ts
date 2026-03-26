import { defineConfig } from "prisma/config";

// Force load variables since Prisma v7 does not automatically read generic .env
// dotenv is optional — dev dependency, not available during Docker build
try {
  const { config } = require("dotenv");
  config();
} catch (e) {
  // Silently ignore if dotenv is not available (Docker build time)
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
