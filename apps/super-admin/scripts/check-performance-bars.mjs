#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(scriptDir, '..');
const nextRoot = path.join(appRoot, '.next');
const configPath = path.join(appRoot, '_docs/adr/adr-09-performance-budgets.json');
const routeManifestPath = path.join(nextRoot, 'app-path-routes-manifest.json');

if (!fs.existsSync(configPath)) {
  console.error('ADR-09 performance verification failed: missing config file.');
  console.error(`- Expected: ${path.relative(appRoot, configPath).replaceAll(path.sep, '/')}`);
  process.exit(1);
}

if (!fs.existsSync(routeManifestPath)) {
  console.error('ADR-09 performance verification failed: missing Next build manifest.');
  console.error('- Run `npm run build` in apps/super-admin before this check.');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const appPathRoutes = JSON.parse(fs.readFileSync(routeManifestPath, 'utf8'));
const routeToAppPath = new Map(
  Object.entries(appPathRoutes).map(([appPathKey, route]) => [route, appPathKey])
);

const routeResults = [];
const violations = [];

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function normalizePath(input) {
  return input.replaceAll(path.sep, '/');
}

function loadingFileForAppPath(appPathKey) {
  const pieces = appPathKey.split('/').filter(Boolean);
  if (pieces.at(-1) !== 'page') return null;
  const loadingPath = path.join(appRoot, 'src', 'app', ...pieces.slice(0, -1), 'loading.tsx');
  return loadingPath;
}

function gatherRouteFiles(manifest) {
  const files = new Set();
  for (const file of manifest.polyfillFiles ?? []) {
    if (typeof file === 'string' && file.endsWith('.js')) files.add(file);
  }
  for (const file of manifest.rootMainFiles ?? []) {
    if (typeof file === 'string' && file.endsWith('.js')) files.add(file);
  }

  const pageValues = Object.values(manifest.pages ?? {});
  for (const entry of pageValues) {
    if (!Array.isArray(entry)) continue;
    for (const file of entry) {
      if (typeof file === 'string' && file.endsWith('.js')) files.add(file);
    }
  }

  return [...files];
}

function gzipBytesForFile(nextRelativeFile) {
  const diskPath = path.join(nextRoot, nextRelativeFile.replace(/^\//, ''));
  if (!fs.existsSync(diskPath)) {
    return { bytes: 0, exists: false };
  }

  const contents = fs.readFileSync(diskPath);
  const gzip = zlib.gzipSync(contents, { level: 9 });
  return { bytes: gzip.length, exists: true };
}

for (const route of config.bundle.trackedRoutes ?? []) {
  const appPathKey = routeToAppPath.get(route);
  if (!appPathKey) {
    violations.push(`Route ${route} is not present in app-path-routes-manifest.`);
    continue;
  }

  const buildManifestPath = path.join(
    nextRoot,
    'server',
    'app',
    ...appPathKey.split('/').filter(Boolean),
    'build-manifest.json'
  );

  if (!fs.existsSync(buildManifestPath)) {
    violations.push(
      `Missing build manifest for ${route} (${normalizePath(path.relative(appRoot, buildManifestPath))}).`
    );
    continue;
  }

  const routeManifest = readJson(buildManifestPath);
  const files = gatherRouteFiles(routeManifest);
  let gzipBytes = 0;

  for (const file of files) {
    const result = gzipBytesForFile(file);
    if (!result.exists) {
      violations.push(
        `Route ${route} references missing client chunk ${file} in ${normalizePath(path.relative(appRoot, buildManifestPath))}.`
      );
      continue;
    }
    gzipBytes += result.bytes;
  }

  const gzipKb = gzipBytes / 1024;
  const budgetKb = config.bundle.routeOverridesKb?.[route] ?? config.bundle.routeBudgetKb;
  routeResults.push({
    route,
    gzipKb,
    budgetKb,
  });

  if (gzipKb > budgetKb) {
    violations.push(
      `Route ${route} exceeds bundle budget (${gzipKb.toFixed(2)} KB > ${budgetKb} KB).`
    );
  }

  if (config.skeletons?.requireLoadingRouteSkeletons) {
    const loadingPath = loadingFileForAppPath(appPathKey);
    if (!loadingPath || !fs.existsSync(loadingPath)) {
      violations.push(`Route ${route} is missing loading.tsx skeleton.`);
    } else {
      const loadingContent = fs.readFileSync(loadingPath, 'utf8');
      if (!/Skeleton/.test(loadingContent)) {
        violations.push(
          `${normalizePath(path.relative(appRoot, loadingPath))} should render Skeleton primitives.`
        );
      }
      if (/spinner/i.test(loadingContent)) {
        violations.push(
          `${normalizePath(path.relative(appRoot, loadingPath))} should avoid spinner-based loading.`
        );
      }
    }
  }
}

for (const relativeFile of config.images?.enforcedFiles ?? []) {
  const fullPath = path.join(appRoot, relativeFile);
  if (!fs.existsSync(fullPath)) {
    violations.push(`Image-enforced file missing: ${relativeFile}`);
    continue;
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  if (/<img\s/i.test(content)) {
    violations.push(`${relativeFile} uses raw <img>; use MediaImage/next/image with dimensions.`);
  }
}

routeResults.sort((a, b) => a.route.localeCompare(b.route));

console.log('ADR-09 performance bars report (gzipped route JS):');
for (const result of routeResults) {
  const status = result.gzipKb > result.budgetKb ? 'OVER' : 'OK';
  console.log(
    `- ${result.route.padEnd(18)} ${result.gzipKb.toFixed(2).padStart(8)} KB / ${String(result.budgetKb).padStart(3)} KB  ${status}`
  );
}

if (violations.length > 0) {
  console.error('\nADR-09 performance verification failed:');
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log('\nADR-09 performance verification passed.');
