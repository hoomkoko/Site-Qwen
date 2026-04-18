#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

const appRoot = path.resolve('apps/super-admin');
const targetRoot = path.join(appRoot, 'src/app');
const violations = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.next' || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (!['page.tsx', 'layout.tsx'].includes(entry.name)) {
      continue;
    }

    const contents = fs.readFileSync(fullPath, 'utf8');
    const relativePath = path.relative(appRoot, fullPath).replaceAll(path.sep, '/');

    if (/^\s*['"]use client['"]/.test(contents)) {
      violations.push(`${relativePath} must remain a Server Component entry point.`);
    }
  }
}

walk(targetRoot);

if (violations.length > 0) {
  console.error('ADR-02 client-boundary verification failed:');
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log('ADR-02 client-boundary verification passed.');
