#!/bin/bash
# =============================================================================
# ABINAWA — Automatic Backup Script
# Stores backups in /backup/abinawa/ with 30-day retention
# =============================================================================

set -euo pipefail

# ── Configuration ─────────────────────────────────────────────────
APP_DIR="/var/www/abinawa-store"
BACKUP_ROOT="/backup/abinawa"
RETENTION_DAYS=30
DATE=$(date +%Y-%m-%d_%H-%M-%S)
BACKUP_DIR="${BACKUP_ROOT}/${DATE}"
LOG_FILE="${BACKUP_ROOT}/backup.log"

# Database config
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-abinawa}"
DB_USER="${DB_USER:-abinawa}"

# S3 config (optional — for off-site backup)
S3_BUCKET="${S3_BUCKET:-}"
S3_ENDPOINT="${S3_ENDPOINT:-}"

# ── Setup ────────────────────────────────────────────────────────
mkdir -p "$BACKUP_DIR"
mkdir -p "$(dirname "$LOG_FILE")"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

cleanup() {
    log "Cleaning up backups older than ${RETENTION_DAYS} days..."
    find "$BACKUP_ROOT" -maxdepth 1 -type d -name "20*" -mtime "+${RETENTION_DAYS}" -exec rm -rf {} \;
    log "Cleanup complete."
}

# ── 1. Database Backup ──────────────────────────────────────────
backup_database() {
    log "Starting database backup..."
    local DB_FILE="${BACKUP_DIR}/database-${DB_NAME}.sql.gz"
    
    if command -v pg_dump &>/dev/null; then
        PGPASSWORD="${DB_PASSWORD:-}" pg_dump \
            -h "$DB_HOST" \
            -p "$DB_PORT" \
            -U "$DB_USER" \
            -d "$DB_NAME" \
            --no-owner \
            --no-acl \
            --format=custom \
            --compress=9 \
            --file="${BACKUP_DIR}/database-${DB_NAME}.dump"
        log "Database backup complete (custom format): ${DB_FILE}"
    else
        log "WARNING: pg_dump not found, skipping database backup"
    fi
}

# ── 2. Application Files Backup ──────────────────────────────────
backup_files() {
    log "Starting application files backup..."
    local FILES_FILE="${BACKUP_DIR}/application-files.tar.zst"
    
    tar \
        --use-compress-program="zstd -19 -T0" \
        -cf "$FILES_FILE" \
        -C "$(dirname "$APP_DIR")" \
        --exclude="node_modules" \
        --exclude=".next/cache" \
        --exclude=".git" \
        --exclude="*.log" \
        "$(basename "$APP_DIR")/apps" \
        "$(basename "$APP_DIR")/packages" \
        "$(basename "$APP_DIR")/package.json" \
        "$(basename "$APP_DIR")/pnpm-lock.yaml" \
        "$(basename "$APP_DIR")/pnpm-workspace.yaml" \
        "$(basename "$APP_DIR")/turbo.json" \
        "$(basename "$APP_DIR")/tsconfig.json" \
        "$(basename "$APP_DIR")/.env.production" \
        "$(basename "$APP_DIR")/next.config.mjs" \
        "$(basename "$APP_DIR")/Dockerfile" \
        2>&1 | tee -a "$LOG_FILE"
    
    log "Application files backup complete: ${FILES_FILE}"
}

# ── 3. Uploads Backup ────────────────────────────────────────────
backup_uploads() {
    log "Starting uploads backup..."
    local UPLOADS_FILE="${BACKUP_DIR}/uploads.tar.zst"
    
    if [ -d "${APP_DIR}/apps/web/public/uploads" ]; then
        tar \
            --use-compress-program="zstd -19 -T0" \
            -cf "$UPLOADS_FILE" \
            -C "${APP_DIR}/apps/web/public" \
            "uploads"
        log "Uploads backup complete: ${UPLOADS_FILE}"
    else
        log "No uploads directory found, skipping"
    fi
}

# ── 4. Nginx Configuration Backup ────────────────────────────────
backup_nginx() {
    log "Starting nginx config backup..."
    local NGINX_FILE="${BACKUP_DIR}/nginx-config.tar.gz"
    
    tar -czf "$NGINX_FILE" \
        -C /etc \
        "nginx/sites-available/abinawa-store" \
        "nginx/globals/" \
        "nginx/ssl/" \
        "letsencrypt/live/www.abinawa-store.com/" \
        2>/dev/null || log "WARNING: Some nginx config files not found"
    
    log "Nginx config backup complete: ${NGINX_FILE}"
}

# ── 5. Environment Variables Backup (encrypted) ───────────────────
backup_env() {
    log "Starting env backup..."
    if command -v gpg &>/dev/null && [ -n "${GPG_RECIPIENT:-}" ]; then
        gpg --encrypt --recipient "$GPG_RECIPIENT" \
            --output "${BACKUP_DIR}/env.gpg" \
            "${APP_DIR}/.env.production"
        log "Environment backup complete (encrypted)"
    else
        log "GPG not configured, copying env file directly (INSECURE)"
        cp "${APP_DIR}/.env.production" "${BACKUP_DIR}/env.backup"
        log "Environment backup complete (plaintext — secure this file!)"
    fi
}

# ── 6. Off-site Sync (S3-compatible) ─────────────────────────────
sync_offsite() {
    if [ -n "$S3_BUCKET" ] && command -v aws &>/dev/null; then
        log "Syncing to S3..."
        if [ -n "$S3_ENDPOINT" ]; then
            aws s3 sync "$BACKUP_DIR" "s3://${S3_BUCKET}/abinawa/${DATE}/" \
                --endpoint-url "$S3_ENDPOINT" \
                --storage-class STANDARD_IA
        else
            aws s3 sync "$BACKUP_DIR" "s3://${S3_BUCKET}/abinawa/${DATE}/" \
                --storage-class STANDARD_IA
        fi
        log "Off-site sync complete"
    else
        log "S3 sync skipped (not configured)"
    fi
}

# ── 7. Verify Backup Integrity ───────────────────────────────────
verify_backup() {
    log "Verifying backup integrity..."
    local errors=0
    
    for f in "$BACKUP_DIR"/*.zst; do
        if [ -f "$f" ]; then
            if zstd -t "$f" 2>/dev/null; then
                log "  OK: $(basename "$f")"
            else
                log "  FAILED: $(basename "$f")"
                errors=$((errors + 1))
            fi
        fi
    done
    
    for f in "$BACKUP_DIR"/*.dump; do
        if [ -f "$f" ]; then
            if pg_restore --list "$f" &>/dev/null; then
                log "  OK: $(basename "$f")"
            else
                log "  FAILED: $(basename "$f")"
                errors=$((errors + 1))
            fi
        fi
    done
    
    if [ "$errors" -eq 0 ]; then
        log "All backups verified successfully"
    else
        log "WARNING: ${errors} backup(s) failed verification"
    fi
}

# ── Generate Backup Manifest ─────────────────────────────────────
generate_manifest() {
    cat > "${BACKUP_DIR}/MANIFEST.txt" << EOF
ABINAWA Backup — ${DATE}
=================================
Source: ${APP_DIR}
Host: $(hostname)
User: $(whoami)
Contents:
$(for f in "$BACKUP_DIR"/*; do
    echo "  $(basename "$f"): $(du -h "$f" | cut -f1)"
done)
=================================
This backup will be automatically deleted after ${RETENTION_DAYS} days.
EOF
    log "Manifest generated"
}

# ── Main ─────────────────────────────────────────────────────────
main() {
    log "=== Starting ABINAWA Backup: ${DATE} ==="
    
    backup_database
    backup_files
    backup_uploads
    backup_nginx
    backup_env
    generate_manifest
    verify_backup
    sync_offsite
    cleanup
    
    log "=== Backup Complete: ${DATE} ==="
    log "Backup size: $(du -sh "$BACKUP_DIR" | cut -f1)"
    log "Backup location: ${BACKUP_DIR}"
}

main "$@"
