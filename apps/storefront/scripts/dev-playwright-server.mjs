import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';

const appRoot = process.cwd();
const workspaceRoot = path.resolve(appRoot, '../..');
const appPort = process.env.PLAYWRIGHT_APP_PORT ?? '3001';
const pgPort = process.env.SEALAND_PLAYWRIGHT_PG_PORT ?? '55432';
const dbName = process.env.SEALAND_PLAYWRIGHT_DB_NAME ?? 'sealand_playwright';
const jwtSecret = process.env.JWT_SECRET ?? 'playwright-local-jwt-secret-value-0123456789';
const databaseUrl = `postgresql://postgres@127.0.0.1:${pgPort}/${dbName}`;
const postgresRoot = path.join(appRoot, '.tmp', 'playwright-postgres');
const postgresDataDir = path.join(postgresRoot, 'data');
const postgresLogPath = path.join(postgresRoot, 'postgres.log');
const nextServerRoot = path.join(appRoot, '.tmp', 'playwright-next');
const nextServerLogPath = path.join(nextServerRoot, 'next-dev.log');
const nextServerErrorLogPath = path.join(nextServerRoot, 'next-dev.err.log');
const nextDistDir = path.join(appRoot, '.next-playwright');
const isWindows = process.platform === 'win32';
const prismaCli = path.join(workspaceRoot, 'node_modules', 'prisma', 'build', 'index.js');
const tsxCli = path.join(workspaceRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const nextCli = path.join(workspaceRoot, 'node_modules', 'next', 'dist', 'bin', 'next');

let shouldStopClusterOnExit = false;

function logStep(message) {
  console.log(`[playwright-dev-server] ${message}`);
}

function spawnSyncOrThrow(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: appRoot,
    stdio: 'inherit',
    shell: false,
    env: {
      ...process.env,
      ...options.env,
    },
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} exited with code ${result.status ?? 'unknown'}`);
  }
}

function spawnSyncCapture(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: appRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
    encoding: 'utf8',
    env: {
      ...process.env,
      ...options.env,
    },
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const output = (result.stderr || result.stdout || '').trim();
    throw new Error(output || `${command} ${args.join(' ')} exited with code ${result.status ?? 'unknown'}`);
  }

  return result.stdout.trim();
}

function resolveExecutable(name) {
  if (!isWindows) {
    return name;
  }

  const envBinDir = process.env.SEALAND_POSTGRES_BIN_DIR;
  if (envBinDir) {
    const candidate = path.join(envBinDir, `${name}.exe`);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  const postgresBaseDir = 'C:\\Program Files\\PostgreSQL';
  if (fs.existsSync(postgresBaseDir)) {
    const versions = fs
      .readdirSync(postgresBaseDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((left, right) => Number(right) - Number(left));

    for (const version of versions) {
      const candidate = path.join(postgresBaseDir, version, 'bin', `${name}.exe`);
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }

  return `${name}.exe`;
}

const pgCtl = resolveExecutable('pg_ctl');
const pgIsReady = resolveExecutable('pg_isready');
const initDb = resolveExecutable('initdb');
const psql = resolveExecutable('psql');

function buildPgEnv() {
  return {
    PGUSER: 'postgres',
  };
}

function isClusterReady() {
  const result = spawnSync(pgIsReady, ['-h', '127.0.0.1', '-p', pgPort, '-U', 'postgres'], {
    cwd: appRoot,
    stdio: 'ignore',
    shell: false,
    env: {
      ...process.env,
      ...buildPgEnv(),
    },
  });

  return result.status === 0;
}

async function waitForClusterReady() {
  const timeoutAt = Date.now() + 30_000;
  while (Date.now() < timeoutAt) {
    if (isClusterReady()) {
      return;
    }
    await delay(500);
  }

  throw new Error(`Timed out waiting for PostgreSQL on 127.0.0.1:${pgPort}`);
}

function getClusterEncoding() {
  return spawnSyncCapture(
    psql,
    ['-h', '127.0.0.1', '-p', pgPort, '-U', 'postgres', '-d', 'postgres', '-tAc', 'SHOW server_encoding'],
    { env: buildPgEnv() }
  );
}

function stopCluster() {
  if (!fs.existsSync(path.join(postgresDataDir, 'postmaster.pid'))) {
    return;
  }

  spawnSync(pgCtl, ['-D', postgresDataDir, 'stop', '-m', 'fast'], {
    cwd: appRoot,
    stdio: 'ignore',
    shell: false,
    env: {
      ...process.env,
      ...buildPgEnv(),
    },
  });
}

function startCluster() {
  fs.mkdirSync(postgresRoot, { recursive: true });
  spawnSyncOrThrow(pgCtl, [
    '-D',
    postgresDataDir,
    '-l',
    postgresLogPath,
    '-o',
    `-p ${pgPort} -h 127.0.0.1`,
    'start',
  ]);
}

function initializeCluster() {
  fs.mkdirSync(postgresRoot, { recursive: true });
  const args = ['-D', postgresDataDir, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8'];

  if (isWindows) {
    args.push('--locale-provider=icu', '--icu-locale=en-US');
  } else {
    args.push('--no-locale');
  }

  spawnSyncOrThrow(initDb, args);
}

async function ensureCluster() {
  const hasExistingCluster = fs.existsSync(path.join(postgresDataDir, 'PG_VERSION'));

  if (hasExistingCluster) {
    if (!isClusterReady()) {
      startCluster();
      shouldStopClusterOnExit = true;
      await waitForClusterReady();
    }

    if (getClusterEncoding() === 'UTF8') {
      return;
    }

    stopCluster();
    fs.rmSync(postgresRoot, { recursive: true, force: true });
  }

  initializeCluster();
  startCluster();
  shouldStopClusterOnExit = true;
  await waitForClusterReady();

  if (getClusterEncoding() !== 'UTF8') {
    throw new Error('Playwright PostgreSQL bootstrap did not produce a UTF-8 cluster.');
  }
}

function ensureDatabase() {
  logStep(`ensuring database ${dbName} on 127.0.0.1:${pgPort}`);
  const exists = spawnSyncCapture(
    psql,
    [
      '-h',
      '127.0.0.1',
      '-p',
      pgPort,
      '-U',
      'postgres',
      '-d',
      'postgres',
      '-tAc',
      `SELECT 1 FROM pg_database WHERE datname = '${dbName}';`,
    ],
    { env: buildPgEnv() }
  );

  if (exists === '1') {
    return;
  }

  spawnSyncOrThrow(
    psql,
    ['-h', '127.0.0.1', '-p', pgPort, '-U', 'postgres', '-d', 'postgres', '-c', `CREATE DATABASE "${dbName}";`],
    { env: buildPgEnv() }
  );
}

function runMigrationsAndSeed() {
  const setupEnv = {
    DATABASE_URL: databaseUrl,
    JWT_SECRET: jwtSecret,
    PRISMA_HIDE_UPDATE_MESSAGE: '1',
  };

  logStep('running prisma migrate deploy');
  spawnSyncOrThrow(process.execPath, [prismaCli, 'migrate', 'deploy'], { env: setupEnv });
  logStep('running prisma db push');
  spawnSyncOrThrow(process.execPath, [prismaCli, 'db', 'push', '--accept-data-loss'], { env: setupEnv });
  logStep('running prisma seed');
  spawnSyncOrThrow(process.execPath, [tsxCli, 'prisma/seed.ts'], { env: setupEnv });
}

function resetNextDist() {
  logStep(`resetting Next.js Playwright dist at ${path.relative(appRoot, nextDistDir)}`);
  fs.rmSync(nextDistDir, { recursive: true, force: true });
}

function startNextServer() {
  logStep(`starting next dev on http://127.0.0.1:${appPort}`);
  fs.mkdirSync(nextServerRoot, { recursive: true });
  const nextServerStdout = fs.openSync(nextServerLogPath, 'a');
  const nextServerStderr = fs.openSync(nextServerErrorLogPath, 'a');
  const child = spawn(process.execPath, [nextCli, 'dev', '--port', appPort], {
    cwd: appRoot,
    stdio: ['ignore', nextServerStdout, nextServerStderr],
    shell: false,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      JWT_SECRET: jwtSecret,
      NEXT_PUBLIC_BASE_URL: `http://127.0.0.1:${appPort}`,
      PLAYWRIGHT_BASE_URL: `http://127.0.0.1:${appPort}`,
      NEXT_PUBLIC_ENABLE_MATERIAL_SYMBOLS: 'false',
      NEXT_DIST_DIR: '.next-playwright',
    },
  });

  const shutdown = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
    if (shouldStopClusterOnExit) {
      stopCluster();
    }
  };

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => shutdown(signal));
  }

  child.on('exit', (code, signal) => {
    fs.closeSync(nextServerStdout);
    fs.closeSync(nextServerStderr);

    if (shouldStopClusterOnExit) {
      stopCluster();
    }

    process.exit(signal ? 0 : (code ?? 0));
  });
}

async function main() {
  logStep('ensuring local postgres cluster');
  await ensureCluster();
  logStep('postgres cluster is ready');
  ensureDatabase();
  runMigrationsAndSeed();
  resetNextDist();
  startNextServer();
}

main().catch((error) => {
  console.error('[playwright-dev-server]', error instanceof Error ? error.message : String(error));
  if (shouldStopClusterOnExit) {
    stopCluster();
  }
  process.exit(1);
});
