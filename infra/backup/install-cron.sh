#!/bin/bash
# =============================================================================
# ABINAWA — Install Backup Cron Jobs
# =============================================================================

set -euo pipefail

BACKUP_SCRIPT="/var/www/abinawa-store/infra/backup/backup.sh"
CRON_FILE="/etc/cron.d/abinawa-backup"

cat > "$CRON_FILE" << 'CRON'
# =============================================================================
# ABINAWA — Backup Cron Jobs
# =============================================================================

SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

# Daily backup at 2:00 AM
0 2 * * * root /var/www/abinawa-store/infra/backup/backup.sh >> /var/log/abinawa/backup.log 2>&1

# Weekly database-only backup (Sun 4:00 AM)
0 4 * * 0 root /var/www/abinawa-store/infra/backup/backup.sh --database-only >> /var/log/abinawa/backup-weekly.log 2>&1

# Monthly full backup with off-site sync (1st of month, 3:00 AM)
0 3 1 * * root /var/www/abinawa-store/infra/backup/backup.sh --sync-s3 >> /var/log/abinawa/backup-monthly.log 2>&1

# Verify latest backup integrity daily at 6:00 AM
0 6 * * * root /var/www/abinawa-store/infra/backup/backup.sh --verify >> /var/log/abinawa/backup-verify.log 2>&1
CRON

chmod 644 "$CRON_FILE"
echo "Cron jobs installed: $CRON_FILE"
echo ""
echo "Schedule:"
echo "  02:00 daily    — Full backup"
echo "  04:00 Sunday   — Database-only backup"
echo "  03:00 1st/month — Full backup + S3 sync"
echo "  06:00 daily    — Backup integrity verification"
echo ""
echo "Backups stored in: /backup/abinawa/"
echo "Retention: 30 days"
