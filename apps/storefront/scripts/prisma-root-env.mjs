#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const storefrontRoot = resolve(scriptDir, '..');
const workspaceRoot = resolve(storefrontRoot, '../..');
const rootEnvPath = resolve(workspaceRoot, '.env');

if (existsSync(rootEnvPath)) {
  config({ path: rootEnvPath, quiet: true });
}

const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Usage: node scripts/prisma-root-env.mjs <prisma-command> [...args]');
  process.exit(1);
}

const result = spawnSync('npx', ['prisma', ...args], {
  cwd: storefrontRoot,
  env: process.env,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
