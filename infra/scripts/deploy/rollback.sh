#!/bin/bash
# =============================================================================
# ABINAWA — Enterprise Rollback Manager
# Supports: Blue-Green rollback, Docker rollback, database rollback
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROLLBACK_DIR="/backup/abinawa/rollback"
DEPLOY_HISTORY="/var/log/abinawa/deploy-history.json"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${CYAN}[$(date '+%H:%M:%S')]${NC} $1"; }
ok()   { echo -e "${GREEN}  ✓${NC} $1"; }
fail() { echo -e "${RED}  ✗${NC} $1"; }
warn() { echo -e "${YELLOW}  ⚠${NC} $1"; }

usage() {
    cat << 'USAGE'
ABINAWA Rollback Manager

Usage: ./rollback.sh <command> [version]

Commands:
  list              List deploy history with versions
  status            Show current rollback capacity
  deploy <version>  Rollback application to specific deploy version
  db <version>      Rollback database to specific migration
  full <version>    Full rollback (app + db) to specific version
  docker <version>  Rollback Docker image to specific tag
  config            Rollback nginx/config files from last backup
USAGE
    exit 1
}

# ── Deploy History ──────────────────────────────────────────────────
init_history() {
    mkdir -p "$(dirname "$DEPLOY_HISTORY")"
    if [ ! -f "$DEPLOY_HISTORY" ]; then
        echo '{"deployments":[]}' > "$DEPLOY_HISTORY"
    fi
}

record_deploy() {
    local version="$1" status="$2"
    init_history
    local entry
    entry=$(cat << EOF
    {
        "version": "$version",
        "timestamp": "$(date -Iseconds)",
        "status": "$status",
        "user": "${SUDO_USER:-$USER}",
        "commit": "$(git -C /var/www/abinawa-store rev-parse --short HEAD 2>/dev/null || echo 'unknown')",
        "rollback_possible": true
    }
EOF
)
    # Prepend to history
    local tmp
    tmp=$(mktemp)
    python3 -c "
import json, sys
with open('$DEPLOY_HISTORY') as f: data = json.load(f)
data['deployments'].insert(0, $entry)
with open('$tmp', 'w') as f: json.dump(data, f, indent=2)
" 2>/dev/null || true
    mv "$tmp" "$DEPLOY_HISTORY" 2>/dev/null || true
}

list_history() {
    init_history
    echo ""
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║              ABINAWA Deploy History                          ║"
    echo "╠══════════════════════════════════════════════════════════════╣"
    python3 -c "
import json, sys
with open('$DEPLOY_HISTORY') as f: data = json.load(f)
for i, d in enumerate(data['deployments'][:20]):
    print(f'║  [{i}] {d[\"version\"]:15s}  {d[\"timestamp\"]:25s}  {d[\"status\"]:8s}  {d[\"commit\"]:10s}  ║')
" 2>/dev/null || cat "$DEPLOY_HISTORY"
    echo "╚══════════════════════════════════════════════════════════════╝"
}

# ── Application Rollback (Blue-Green) ──────────────────────────────
rollback_app() {
    local target_version="${1:-previous}"
    
    log "=== Application Rollback to: $target_version ==="
    
    if [ "$target_version" = "previous" ]; then
        # Use blue-green to swap back
        log "Rolling back via blue-green swap..."
        bash "$SCRIPT_DIR/blue-green-deploy.sh" switch
        ok "Blue-Green swap completed"
        record_deploy "rollback-$(date +%s)" "rolled-back"
        return 0
    fi
    
    # Specific version rollback via Docker tag
    log "Pulling specific image version: $target_version"
    docker pull "ghcr.io/abinawa/web:${target_version}" || {
        fail "Image not found: ghcr.io/abinawa/web:${target_version}"
        return 1
    }
    
    # Deploy via blue-green with specific tag
    bash "$SCRIPT_DIR/blue-green-deploy.sh" deploy "$target_version"
    record_deploy "$target_version" "rolled-back"
    ok "Rollback to $target_version complete"
}

# ── Database Rollback ──────────────────────────────────────────────
rollback_db() {
    local target="${1:-previous}"
    
    log "=== Database Rollback ==="
    
    if [ ! -d /backup/abinawa ]; then
        fail "No database backups found"
        return 1
    fi
    
    # Find latest database dump
    local dump_file
    dump_file=$(find /backup/abinawa -name "*.dump" -type f | sort -r | head -1)
    
    if [ -z "$dump_file" ]; then
        fail "No database dump files found"
        return 1
    fi
    
    log "Restoring from: $dump_file"
    
    # Stop application
    systemctl stop abinawa-store 2>/dev/null || true
    docker stop abinawa-app 2>/dev/null || true
    
    # Restore database
    if command -v pg_restore &>/dev/null; then
        pg_restore --clean --if-exists --no-owner --no-acl \
            -d "${DB_NAME:-abinawa}" \
            "$dump_file" 2>&1 | tail -5
        ok "Database restored from $dump_file"
    else
        warn "pg_restore not found, skipping database restore"
    fi
    
    # Start application
    systemctl start abinawa-store 2>/dev/null || true
    docker start abinawa-app 2>/dev/null || true
    
    record_deploy "db-rollback-$(basename "$dump_file" .dump)" "rolled-back"
}

# ── Docker Image Rollback ──────────────────────────────────────────
rollback_docker() {
    local target_tag="${1:-previous}"
    
    log "=== Docker Image Rollback ==="
    
    if [ "$target_tag" = "previous" ]; then
        # Get the second-last image tag
        target_tag=$(docker images ghcr.io/abinawa/web --format '{{.Tag}}' | head -2 | tail -1)
        if [ -z "$target_tag" ]; then
            fail "No previous image found"
            return 1
        fi
    fi
    
    log "Rolling back Docker image to: $target_tag"
    docker tag "ghcr.io/abinawa/web:${target_tag}" "ghcr.io/abinawa/web:latest"
    ok "Docker image rolled back to $target_tag"
    record_deploy "$target_tag" "docker-rollback"
}

# ── Configuration Rollback ─────────────────────────────────────────
rollback_config() {
    log "=== Configuration Rollback ==="
    
    local config_backup
    config_backup=$(find /backup/abinawa -name "nginx-config.tar.gz" -type f | sort -r | head -1)
    
    if [ -z "$config_backup" ]; then
        fail "No config backups found"
        return 1
    fi
    
    log "Restoring nginx configs from: $config_backup"
    tar -xzf "$config_backup" -C /etc/
    nginx -t && systemctl reload nginx
    ok "Configuration restored"
}

# ── Full Rollback ──────────────────────────────────────────────────
rollback_full() {
    local target="${1:-previous}"
    
    log "=== FULL ROLLBACK to: $target ==="
    
    warning "This will stop the application and restore from backup."
    warning "Expected downtime: 2-5 minutes."
    echo ""
    read -r -p "Continue? [y/N] " response
    if [[ ! "$response" =~ ^[yY] ]]; then
        log "Rollback cancelled"
        exit 0
    fi
    
    rollback_db "$target"
    rollback_app "$target"
    rollback_docker "$target"
    
    log "Full rollback complete. Running health check..."
    sleep 10
    bash "$SCRIPT_DIR/../health-check.sh" || warn "Health check reported issues"
}

# ── Rollback Status ────────────────────────────────────────────────
cmd_status() {
    init_history
    echo ""
    echo "╔══════════════════════════════════════════╗"
    echo "║     ABINAWA Rollback Capacity            ║"
    echo "╠══════════════════════════════════════════╣"
    
    # Blue-Green (instant)
    local active_env
    active_env=$(cat /var/run/abinawa-deploy.state 2>/dev/null | grep ACTIVE | cut -d= -f2 || echo "blue")
    echo "║  Blue-Green:   SWAP READY (active: $active_env) ║"
    
    # Docker images
    local image_count
    image_count=$(docker images ghcr.io/abinawa/web --format '{{.Tag}}' 2>/dev/null | wc -l)
    echo "║  Docker images: $(printf '%-4s' "$image_count") available                        ║"
    
    # Database backups
    local db_backup_count
    db_backup_count=$(find /backup/abinawa -name "*.dump" -type f 2>/dev/null | wc -l)
    echo "║  DB backups:    $(printf '%-4s' "$db_backup_count") available                        ║"
    
    # Config backups
    local config_backup_count
    config_backup_count=$(find /backup/abinawa -name "nginx-config*" -type f 2>/dev/null | wc -l)
    echo "║  Config backups: $(printf '%-4s' "$config_backup_count") available                       ║"
    
    # Deploy count
    local deploy_count
    deploy_count=$(python3 -c "import json; f=open('$DEPLOY_HISTORY'); d=json.load(f); print(len(d['deployments']))" 2>/dev/null || echo "0")
    echo "║  Deploy history: $(printf '%-4s' "$deploy_count") entries                        ║"
    echo "╚══════════════════════════════════════════╝"
}

# ── Main ────────────────────────────────────────────────────────────
main() {
    local command="${1:-list}"
    shift 2>/dev/null || true
    
    case "$command" in
        list)    list_history ;;
        status)  cmd_status ;;
        deploy)  rollback_app "${1:-previous}" ;;
        db)      rollback_db "${1:-previous}" ;;
        full)    rollback_full "${1:-previous}" ;;
        docker)  rollback_docker "${1:-previous}" ;;
        config)  rollback_config ;;
        *)       usage ;;
    esac
}

main "$@"
