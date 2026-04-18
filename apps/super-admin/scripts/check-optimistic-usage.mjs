#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

const appRoot = path.resolve('apps/super-admin');
const srcRoot = path.join(appRoot, 'src');
const allowlistPath = path.join(appRoot, '_docs/adr/adr-08-optimistic-allowlist.json');
const allowlist = new Map(
  JSON.parse(fs.readFileSync(allowlistPath, 'utf8')).map((entry) => [entry.path, entry])
);
const matches = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.next' || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (!/\.(ts|tsx)$/.test(entry.name)) {
      continue;
    }

    const contents = fs.readFileSync(fullPath, 'utf8');
    if (!contents.includes('useOptimistic(')) {
      continue;
    }

    matches.push(path.relative(appRoot, fullPath).replaceAll(path.sep, '/'));
  }
}

walk(srcRoot);

const violations = [];

for (const match of matches) {
  if (!allowlist.has(match)) {
    violations.push(`${match} uses useOptimistic() without an ADR-08 allowlist entry.`);
  }
}

for (const allowlistedPath of allowlist.keys()) {
  if (!matches.includes(allowlistedPath)) {
    violations.push(
      `${allowlistedPath} is listed in ADR-08 optimistic allowlist but no longer uses useOptimistic().`
    );
  }
}

if (violations.length > 0) {
  console.error('ADR-08 optimistic-usage verification failed:');
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log('ADR-08 optimistic-usage verification passed.');
