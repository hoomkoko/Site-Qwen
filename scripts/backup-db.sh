#!/usr/bin/env bash
# scripts/backup-db.sh
# Usage: bash scripts/backup-db.sh
#
# Requires: pg_dump, DATABASE_URL env var (postgresql://user:pass@host:port/db)
# Backups are stored in /var/backups/sealand-postgres/ on the VPS.
# Files older than 7 days are automatically removed.

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/sealand-postgres}"
KEEP_DAYS=7
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="sealand_${TIMESTAMP}.sql.gz"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "[ERROR] DATABASE_URL is not set. Aborting." >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

echo "[INFO] Starting backup → ${BACKUP_DIR}/${FILENAME}"
pg_dump "$DATABASE_URL" | gzip > "${BACKUP_DIR}/${FILENAME}"

SIZE=$(du -sh "${BACKUP_DIR}/${FILENAME}" | cut -f1)
echo "[INFO] Backup complete. Size: ${SIZE}"

# Remove files older than KEEP_DAYS days
DELETED=$(find "$BACKUP_DIR" -name "sealand_*.sql.gz" -mtime +${KEEP_DAYS} -print -delete | wc -l | tr -d ' ')
if [[ "$DELETED" -gt 0 ]]; then
  echo "[INFO] Removed ${DELETED} backup(s) older than ${KEEP_DAYS} days."
fi

echo "[OK] Backup finished at $(date)."
