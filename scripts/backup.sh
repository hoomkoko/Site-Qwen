#!/bin/bash
set -euo pipefail

# ─── SeaLand — PostgreSQL Backup Script ──────────────────
# Cron: 0 2 * * * /var/www/sealand/scripts/backup.sh
# Her gece 02:00'de çalışır, son 30 günlük yedekleri tutar.

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/sealand"
DB_NAME="sealand_prod"
DB_USER="sealand"
LOG_FILE="/var/log/sealand-backup.log"

mkdir -p "$BACKUP_DIR"

echo "[$(date -Iseconds)] Backup started" >> "$LOG_FILE"

# Dump & compress
if pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_DIR/sealand_${DATE}.sql.gz"; then
  SIZE=$(du -h "$BACKUP_DIR/sealand_${DATE}.sql.gz" | cut -f1)
  echo "[$(date -Iseconds)] Backup OK — $SIZE" >> "$LOG_FILE"
else
  echo "[$(date -Iseconds)] ERROR: Backup failed" >> "$LOG_FILE"
  exit 1
fi

# Remove backups older than 30 days
DELETED=$(find "$BACKUP_DIR" -name "*.sql.gz" -mtime +30 -print -delete | wc -l)
if [ "$DELETED" -gt 0 ]; then
  echo "[$(date -Iseconds)] Cleaned $DELETED old backup(s)" >> "$LOG_FILE"
fi
