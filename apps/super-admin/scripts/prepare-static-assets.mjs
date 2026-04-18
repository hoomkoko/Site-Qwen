import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const appRoot = process.cwd();
const source = path.resolve(appRoot, '../storefront/public/logolar/favicon.png');
const targetDir = path.resolve(appRoot, 'public/logolar');
const target = path.resolve(targetDir, 'favicon.png');

await mkdir(targetDir, { recursive: true });
await copyFile(source, target);
