#!/bin/bash
# =============================================================================
# ABINAWA — Blue-Green Zero-Downtime Deployment
# Manages two independent stacks: blue (3001) / green (3002)
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/../../.." && pwd)"
STATE_FILE="/var/run/abinawa-deploy.state"

# Colors
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${CYAN}[$(date '+%H:%M:%S')]${NC} $1"; }
ok()   { echo -e "${GREEN}  ✓${NC} $1"; }
fail() { echo -e "${RED}  ✗${NC} $1"; }
warn() { echo -e "${YELLOW}  ⚠${NC} $1"; }

# ── Help ────────────────────────────────────────────────────────────
usage() {
    cat << 'USAGE'
ABINAWA Blue-Green Deployment Manager

Usage: ./blue-green-deploy.sh <command> [options]

Commands:
  status              Show current active/inactive environments
  deploy              Build & deploy to inactive environment, then switch
  switch <blue|green> Manually switch active environment
  promote <blue|green> Mark environment as production-stable
  health              Health check both environments
  logs                Tail logs from inactive environment

Options:
  --tag <image_tag>   Specific Docker image tag (default: latest)
  --skip-build        Skip build, use existing image
  --timeout <secs>    Health check timeout (default: 120)
USAGE
    exit 1
}

# ── State Management ────────────────────────────────────────────────
get_state() {
    if [ -f "$STATE_FILE" ]; then
        source "$STATE_FILE"
    else
        ACTIVE="blue"
        INACTIVE="green"
        ACTIVE_PORT=3001
        INACTIVE_PORT=3002
    fi
}

save_state() {
    cat > "$STATE_FILE" << EOF
ACTIVE="$ACTIVE"
INACTIVE="$INACTIVE"
ACTIVE_PORT="$ACTIVE_PORT"
INACTIVE_PORT="$INACTIVE_PORT"
LAST_DEPLOY="$(date -Iseconds)"
DEPLOY_VERSION="$DEPLOY_VERSION"
EOF
    ok "State saved: active=$ACTIVE (port $ACTIVE_PORT)"
}

switch_state() {
    local old_active="$ACTIVE"
    ACTIVE="$INACTIVE"
    INACTIVE="$old_active"
    ACTIVE_PORT="$INACTIVE_PORT"
    INACTIVE_PORT="$old_active == blue" && echo 3001 || echo 3002
    # Fix port swap
    if [ "$ACTIVE" = "blue" ]; then
        ACTIVE_PORT=3001; INACTIVE_PORT=3002
    else
        ACTIVE_PORT=3002; INACTIVE_PORT=3001
    fi
}

# ── Health Check ────────────────────────────────────────────────────
wait_healthy() {
    local port="$1" timeout="${2:-120}"
    log "Waiting for port $port to become healthy (timeout: ${timeout}s)..."
    for i in $(seq 1 "$timeout"); do
        if curl -sf "http://127.0.0.1:${port}/api/health" >/dev/null 2>&1; then
            ok "Port $port is healthy"
            return 0
        fi
        sleep 2
    done
    fail "Port $port did not become healthy within ${timeout}s"
    return 1
}

check_env() {
    local color="$1" port="$2"
    local code
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${port}/api/health" 2>/dev/null || echo "000")
    if [ "$code" = "200" ]; then
        ok "$color (port $port): HEALTHY (HTTP $code)"
        return 0
    else
        fail "$color (port $port): UNHEALTHY (HTTP $code)"
        return 1
    fi
}

# ── Build ────────────────────────────────────────────────────────────
build_inactive() {
    local tag="${1:-latest}"
    log "Building Docker image for inactive environment ($INACTIVE)..."
    
    cd "$PROJECT_DIR"
    
    # Build with Docker
    docker build \
        -f apps/web/Dockerfile \
        -t "ghcr.io/abinawa/web:${tag}" \
        -t "ghcr.io/abinawa/web:${INACTIVE}" \
        --build-arg BUILDKIT_INLINE_CACHE=1 \
        .
    
    ok "Docker image built: ghcr.io/abinawa/web:${tag}"
}

# ── Deploy to Inactive ──────────────────────────────────────────────
deploy_inactive() {
    local tag="${1:-latest}"
    log "Deploying to $INACTIVE environment (port $INACTIVE_PORT)..."
    
    # Stop any existing container on inactive port
    docker stop "abinawa-app-${INACTIVE}" 2>/dev/null || true
    docker rm "abinawa-app-${INACTIVE}" 2>/dev/null || true
    
    # Start new container on inactive port
    docker run -d \
        --name "abinawa-app-${INACTIVE}" \
        --hostname "abinawa-app-${INACTIVE}" \
        --restart unless-stopped \
        --network abinawa-backend \
        --network abinawa-frontend \
        -p "127.0.0.1:${INACTIVE_PORT}:3000" \
        -e PORT=3000 \
        -e HOSTNAME=0.0.0.0 \
        -e NODE_ENV=production \
        -e NEXT_TELEMETRY_DISABLED=1 \
        --env-file /var/www/abinawa-store/.env.production \
        --env-file /var/www/abinawa-store/apps/web/.env.production \
        --memory 1g \
        --memory-swap 1g \
        --cpus 2 \
        --health-cmd "node -e \"fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\"" \
        --health-interval 10s \
        --health-retries 5 \
        --health-start-period 30s \
        --health-timeout 5s \
        --log-driver json-file \
        --log-opt max-size=10m \
        --log-opt max-file=5 \
        --log-opt tag="{{.Name}}" \
        "ghcr.io/abinawa/web:${tag}"
    
    ok "Container abinawa-app-${INACTIVE} started on port $INACTIVE_PORT"
}

# ── Switch Traffic ──────────────────────────────────────────────────
switch_traffic() {
    log "Switching traffic from $ACTIVE → ${INACTIVE}..."
    
    # Update active upstream via env variable or reload
    export ACTIVE_UPSTREAM="$INACTIVE"
    systemctl reload nginx || nginx -s reload
    
    # Wait for Nginx to pick up new upstream
    sleep 3
    
    # Verify traffic is flowing to new environment
    local upstream_header
    upstream_header=$(curl -sI "https://www.abinawa-store.com/api/health" 2>/dev/null | grep -i 'x-upstream' | awk '{print $2}' | tr -d '\r')
    
    if echo "$upstream_header" | grep -qi "$INACTIVE"; then
        ok "Traffic switched to $INACTIVE (confirmed via X-Upstream header)"
    else
        warn "Could not verify upstream header, but reload completed"
    fi
}

# ── Rollback ────────────────────────────────────────────────────────
rollback_inactive() {
    log "Rolling back: keeping $ACTIVE as active environment..."
    warn "No rollback needed — $ACTIVE was never removed from rotation"
}

# ── Cleanup ─────────────────────────────────────────────────────────
cleanup_inactive() {
    log "Cleaning up old $INACTIVE environment..."
    docker stop "abinawa-app-${INACTIVE}" 2>/dev/null || true
    docker rm "abinawa-app-${INACTIVE}" 2>/dev/null || true
    docker image prune -f --filter "label=abinawa" 2>/dev/null || true
    ok "Cleanup complete"
}

# ── Commands ────────────────────────────────────────────────────────
cmd_status() {
    get_state
    echo ""
    echo "╔══════════════════════════════════════════╗"
    echo "║     ABINAWA Blue-Green Status            ║"
    echo "╠══════════════════════════════════════════╣"
    echo "║  Active:    $(printf '%-20s' "$ACTIVE (port $ACTIVE_PORT)")  ║"
    echo "║  Inactive:  $(printf '%-20s' "$INACTIVE (port $INACTIVE_PORT)")  ║"
    echo "║  Last deploy: ${LAST_DEPLOY:-never}  ║"
    echo "╚══════════════════════════════════════════╝"
    echo ""
    check_env "blue" 3001 || true
    check_env "green" 3002 || true
}

cmd_deploy() {
    local tag="${1:-latest}" timeout="${2:-120}"
    
    get_state
    log "=== BLUE-GREEN DEPLOYMENT ==="
    log "Target: inactive=$INACTIVE (port $INACTIVE_PORT)"
    
    build_inactive "$tag"
    deploy_inactive "$tag"
    
    if wait_healthy "$INACTIVE_PORT" "$timeout"; then
        switch_traffic
        save_state
        ok "Deployment to $INACTIVE complete and active"
    else
        fail "Deployment failed — $INACTIVE not healthy"
        rollback_inactive
        return 1
    fi
}

cmd_switch() {
    local target="${1:-}"
    if [ "$target" != "blue" ] && [ "$target" != "green" ]; then
        fail "Specify 'blue' or 'green'"
        exit 1
    fi
    get_state
    if [ "$ACTIVE" = "$target" ]; then
        warn "$target is already active"
        return 0
    fi
    INACTIVE="$ACTIVE"
    ACTIVE="$target"
    if [ "$ACTIVE" = "blue" ]; then
        ACTIVE_PORT=3001; INACTIVE_PORT=3002
    else
        ACTIVE_PORT=3002; INACTIVE_PORT=3001
    fi
    switch_traffic
    save_state
}

cmd_health() {
    get_state
    echo ""
    check_env "blue" 3001 || true
    check_env "green" 3002 || true
    echo ""
    log "Production:"
    curl -sI "https://www.abinawa-store.com/api/health" | head -5
}

# ── Main ─────────────────────────────────────────────────────────────
main() {
    local command="${1:-status}"
    shift 2>/dev/null || true
    
    case "$command" in
        status)  cmd_status ;;
        deploy)  cmd_deploy "${1:-latest}" "${2:-120}" ;;
        switch)  cmd_switch "${1:-}" ;;
        health)  cmd_health ;;
        promote) get_state; log "Promoting $1 to production-stable" ;;
        logs)    get_state; docker logs --tail 100 -f "abinawa-app-${INACTIVE}" ;;
        *)       usage ;;
    esac
}

main "$@"
