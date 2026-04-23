#!/usr/bin/env node

import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';

const require = createRequire(import.meta.url);
const scriptDir = dirname(fileURLToPath(import.meta.url));
const storefrontRoot = resolve(scriptDir, '..');
const workspaceRoot = resolve(storefrontRoot, '../..');

config({ path: resolve(workspaceRoot, '.env'), quiet: true });

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Check the workspace root .env file.');
  process.exit(1);
}

const { PrismaClient } = require('../src/generated/prisma');
const { PrismaPg } = require('@prisma/adapter-pg');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

try {
  const [users, tours, tourOptions, categories, destinations, bookings, reviews] =
    await Promise.all([
      prisma.user.count(),
      prisma.tour.count(),
      prisma.tourOption.count(),
      prisma.tourCategory.count(),
      prisma.destination.count(),
      prisma.booking.count(),
      prisma.review.count(),
    ]);

  console.table({
    users,
    tours,
    tourOptions,
    categories,
    destinations,
    bookings,
    reviews,
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
