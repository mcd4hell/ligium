#!/usr/bin/env bash
# Günlük yedek (crontab: 0 4 * * * /opt/ligium/deploy/backup.sh)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
STAMP=$(date +%F)
sqlite3 data/ligium.db ".backup backups/ligium-$STAMP.db"
tar -czf "backups/uploads-$STAMP.tar.gz" -C data uploads 2>/dev/null || true
find backups -type f -mtime +14 -delete
