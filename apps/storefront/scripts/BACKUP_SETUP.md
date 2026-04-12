# DB Backup Setup — Sealand

## Overview

`scripts/backup-db.sh` performs a compressed `pg_dump` of the production PostgreSQL database, timestamps the file, and removes backups older than 7 days.

Backups are stored on the VPS at `/var/backups/sealand-postgres/`.

---

## First-time Setup (VPS)

### 1. Copy the script to the VPS

```bash
scp scripts/backup-db.sh root@187.124.170.232:/root/sealand-backup.sh
chmod +x /root/sealand-backup.sh
```

### 2. Verify it works manually

```bash
DATABASE_URL="postgresql://USER:PASS@localhost:5432/sealand" bash /root/sealand-backup.sh
```

Replace `USER`, `PASS`, and `sealand` with the values from your Coolify environment. You can find them in the Coolify UI under *Environment Variables*.

Check the output file was created:

```bash
ls -lh /var/backups/sealand-postgres/
```

### 3. Schedule with cron (runs every night at 03:00)

```bash
crontab -e
```

Add the following line (replace the DATABASE_URL values):

```
0 3 * * * DATABASE_URL="postgresql://USER:PASS@localhost:5432/sealand" /root/sealand-backup.sh >> /var/log/sealand-backup.log 2>&1
```

Save and exit. Verify the cron is registered:

```bash
crontab -l
```

---

## Restore from Backup

To restore a specific backup:

```bash
# Pick the file you want to restore
BACKUP_FILE=/var/backups/sealand-postgres/sealand_20260401_030000.sql.gz

# Drop and recreate the database (DESTRUCTIVE — stop the app first)
psql "$DATABASE_URL" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Restore
gunzip -c "$BACKUP_FILE" | psql "$DATABASE_URL"
```

> **Warning:** Always stop the application container before restoring to avoid write conflicts.

---

## Environment Variable Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | Full Postgres connection string | `postgresql://sealand:secret@localhost:5432/sealand` |
| `BACKUP_DIR` | Override backup directory | `/mnt/backups` (optional) |
