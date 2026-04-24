import { spawn } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';

const appDir = process.cwd();
const standaloneAppDir = path.join(appDir, '.next', 'standalone', 'apps', 'super-admin');

function copyRuntimeAsset(source, target) {
  if (!existsSync(source)) return;
  cpSync(source, target, { recursive: true, force: true });
}

copyRuntimeAsset(
  path.join(appDir, '.next', 'static'),
  path.join(standaloneAppDir, '.next', 'static')
);
copyRuntimeAsset(path.join(appDir, 'public'), path.join(standaloneAppDir, 'public'));

const child = spawn(process.execPath, ['.next/standalone/apps/super-admin/server.js'], {
  cwd: appDir,
  env: {
    ...process.env,
    PORT: process.env.PORT || '3002',
    HOSTNAME: process.env.HOSTNAME || '0.0.0.0',
  },
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});
