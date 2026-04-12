import { spawn } from 'node:child_process';

const child = spawn(process.execPath, ['.next/standalone/apps/super-admin/server.js'], {
  cwd: process.cwd(),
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
