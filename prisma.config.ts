import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Force load variables since Prisma v7 does not automatically read generic .env
config();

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
