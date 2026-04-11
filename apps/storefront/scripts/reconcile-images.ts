/**
 * scripts/reconcile-images.ts
 * Usage: npx tsx scripts/reconcile-images.ts
 *
 * Checks each GalleryImage DB record against disk and reports:
 *   - missing: DB record exists but file not found on disk
 *   - orphaned: file on disk (/uploads/) has no matching DB record
 *
 * Read-only — does NOT modify DB or disk.
 * Output: console + scripts/reconcile-report.json
 */

import { PrismaClient } from '../src/generated/prisma';
import { existsSync, readdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const prisma = new PrismaClient();
const PUBLIC_DIR = join(process.cwd(), 'public');
const UPLOADS_DIR = join(PUBLIC_DIR, 'uploads');

async function main() {
  console.log('Fetching GalleryImage records from DB...');
  const records = await prisma.galleryImage.findMany({ select: { id: true, url: true } });
  console.log(`  Found ${records.length} records.`);

  // Check which DB records have missing files
  const missing: { id: string; url: string }[] = [];
  for (const rec of records) {
    if (!rec.url.startsWith('/uploads/') && !rec.url.startsWith('/fotolar/')) continue;
    const filePath = join(PUBLIC_DIR, rec.url);
    if (!existsSync(filePath)) {
      missing.push({ id: rec.id, url: rec.url });
    }
  }

  // Check which /uploads/ files have no DB record
  const dbUrls = new Set(records.map((r) => r.url));
  const orphaned: string[] = [];
  if (existsSync(UPLOADS_DIR)) {
    for (const filename of readdirSync(UPLOADS_DIR)) {
      const url = `/uploads/${filename}`;
      if (!dbUrls.has(url)) {
        orphaned.push(url);
      }
    }
  }

  const report = {
    generatedAt: new Date().toISOString(),
    totalDbRecords: records.length,
    missingFiles: missing,
    orphanedFiles: orphaned,
  };

  const reportPath = join(process.cwd(), 'scripts', 'reconcile-report.json');
  writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log('\n=== Reconciliation Report ===');
  console.log(`  Missing files (DB has record, file not on disk): ${missing.length}`);
  missing.forEach((m) => console.log(`    [MISSING] ${m.url}  (id: ${m.id})`));
  console.log(`  Orphaned files (file on disk, no DB record): ${orphaned.length}`);
  orphaned.forEach((o) => console.log(`    [ORPHAN]  ${o}`));
  console.log(`\nReport saved to: scripts/reconcile-report.json`);

  await prisma.$disconnect();
  process.exit(missing.length + orphaned.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
