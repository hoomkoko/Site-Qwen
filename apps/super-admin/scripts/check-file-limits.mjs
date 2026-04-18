#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

const appRoot = path.resolve('apps/super-admin');
const srcRoot = path.join(appRoot, 'src');
const exceptionsPath = path.join(appRoot, '_docs/adr/adr-06-file-size-exceptions.json');
const exceptions = JSON.parse(fs.readFileSync(exceptionsPath, 'utf8'));
const exceptionMap = new Map(exceptions.map((entry) => [entry.path, entry]));
const violations = [];
const staleExceptions = new Set(exceptionMap.keys());

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.next' || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (!/\.(ts|tsx)$/.test(entry.name) || /\.test\.(ts|tsx)$/.test(entry.name)) {
      continue;
    }

    const relativePath = path.relative(appRoot, fullPath).replaceAll(path.sep, '/');
    const lineCount = fs.readFileSync(fullPath, 'utf8').split('\n').length;
    const limit = entry.name.endsWith('.tsx') ? 400 : 600;

    if (lineCount > limit) {
      const exception = exceptionMap.get(relativePath);
      if (!exception) {
        violations.push(`${relativePath} has ${lineCount} lines (limit ${limit}).`);
      } else {
        staleExceptions.delete(relativePath);
      }
    } else if (exceptionMap.has(relativePath)) {
      violations.push(`${relativePath} is under the limit now; remove its ADR-06 exception entry.`);
      staleExceptions.delete(relativePath);
    }
  }
}

walk(srcRoot);

for (const stalePath of staleExceptions) {
  violations.push(`${stalePath} is listed in ADR-06 exceptions but was not found during scan.`);
}

if (violations.length > 0) {
  console.error('ADR-06 file-size verification failed:');
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log('ADR-06 file-size verification passed.');
