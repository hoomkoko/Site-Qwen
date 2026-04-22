import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(appRoot, '../..');

function loadEnvFile(relativePath, override = false) {
  const absolutePath = path.resolve(workspaceRoot, relativePath);

  if (!fs.existsSync(absolutePath)) {
    return;
  }

  dotenv.config({
    path: absolutePath,
    override,
  });
}

loadEnvFile('.env');
loadEnvFile('.env.local', true);
loadEnvFile(path.join('apps', 'storefront', '.env'));
loadEnvFile(path.join('apps', 'storefront', '.env.local'), true);

const nextCli = path.join(workspaceRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
const args = [nextCli, 'dev', ...process.argv.slice(2)];
const child = spawn(process.execPath, args, {
  cwd: appRoot,
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});
