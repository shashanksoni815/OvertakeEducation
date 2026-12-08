# MongoDB Backup & Restore Procedure

## Option 1: MongoDB Atlas Automated Backups (Recommended in Production)
1. Enable **Continuous Cloud Backup** or **Daily Scheduled Snapshots** in MongoDB Atlas.
2. Retain daily snapshots for at least 30 days and enable Point-in-Time Recovery (PITR).
3. Test restoring a snapshot to a staging cluster quarterly.

## Option 2: Scheduled `mongodump` / `mongorestore` (Self-Hosted or Portable Export)
Create a compressed timestamped backup:
```bash
mongodump --uri="$MONGODB_URI" --archive="backups/overtake-$(date +%F).gz" --gzip
```

Restore from an archive (replaces existing collections cleanly when `--drop` is passed):
```bash
mongorestore --uri="$MONGODB_URI" --archive="backups/overtake-2026-12-08.gz" --gzip --drop
```

## Option 3: Built-in Portable JSON Backup Script (Works without `mongodump` installed)
Export all collections (preserving MongoDB Extended JSON types) to a timestamped JSON archive in `backups/`:
```bash
npx --prefix backend tsx scripts/backup-mongo.ts export
```
Verify restore against a target database URI (`BACKUP_TARGET_URI` overrides `MONGODB_URI` so you can test restore safely into a staging DB):
```bash
npx --prefix backend tsx scripts/backup-mongo.ts restore backups/overtake-backup-<timestamp>.json
```
