#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(scriptDir, '..');
const srcRoot = path.join(appRoot, 'src');
const componentsCssPath = path.join(srcRoot, 'app', 'components.css');
const violations = [];

function toPosix(value) {
  return value.replaceAll(path.sep, '/');
}

function walk(dir, visitor) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.next' || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, visitor);
      continue;
    }
    visitor(fullPath);
  }
}

if (!fs.existsSync(componentsCssPath)) {
  violations.push('Missing required stylesheet: src/app/components.css');
} else {
  const css = fs.readFileSync(componentsCssPath, 'utf8');

  const expectSingle = (label, regex) => {
    const matches = [...css.matchAll(regex)];
    if (matches.length !== 1) {
      violations.push(
        `${label} must be defined exactly once in src/app/components.css (found ${matches.length}).`
      );
    }
  };

  expectSingle('control-main', /^\.control-main\s*\{/gm);
  expectSingle('control-toolbar', /^\.control-toolbar\s*\{/gm);
  expectSingle('control-main-scroll', /^\.control-main-scroll\s*\{/gm);
  expectSingle('base panel block', /^\.cp-panel\s*\{/gm);

  if (/^\.(workspace-page|workspace-panel)\b/gm.test(css)) {
    violations.push('src/app/components.css still contains legacy workspace-* layout selectors.');
  }
}

walk(srcRoot, (fullPath) => {
  const ext = path.extname(fullPath);
  if (ext !== '.ts' && ext !== '.tsx') return;

  const content = fs.readFileSync(fullPath, 'utf8');
  const rel = toPosix(path.relative(appRoot, fullPath));

  if (content.includes('workspace-page') || content.includes('workspace-panel')) {
    violations.push(`${rel} still uses legacy workspace-* layout classes.`);
  }

  if (content.includes('components/workspace/')) {
    violations.push(`${rel} still imports from the retired workspace compatibility layer.`);
  }
});

const catalogToursRoot = path.join(srcRoot, 'app', '(protected)', 'catalog', 'tours');
if (fs.existsSync(catalogToursRoot)) {
  const remainingRouteFiles = [];
  walk(catalogToursRoot, (fullPath) => {
    if (!/\.(ts|tsx)$/.test(fullPath)) return;
    remainingRouteFiles.push(toPosix(path.relative(srcRoot, fullPath)));
  });

  for (const routeFile of remainingRouteFiles) {
    if (routeFile !== 'app/(protected)/catalog/tours/page.tsx') {
      violations.push(
        `${routeFile} keeps duplicate route-era implementation under /catalog/tours.`
      );
    }
  }
}

const workspaceDir = path.join(srcRoot, 'components', 'workspace');
if (fs.existsSync(workspaceDir)) {
  walk(workspaceDir, (fullPath) => {
    if (!/\.(ts|tsx)$/.test(fullPath)) return;
    violations.push(
      `${toPosix(path.relative(srcRoot, fullPath))} should be removed or migrated out of components/workspace.`
    );
  });
}

if (violations.length > 0) {
  console.error('ADR-07 style governance verification failed:');
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log('ADR-07 style governance verification passed.');
