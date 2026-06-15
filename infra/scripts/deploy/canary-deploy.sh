#!/bin/bash
# =============================================================================
# ABINAWA — Canary Deployment Manager
# Gradual traffic shifting with automated rollback on failure
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CANARY_PORT=3003
CANARY_WEIGHT_FILE="/var/run/abinawa-canary-weight"
CANARY_STATE_FILE="/var/run/abinawa-canary.state"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${CYAN}[$(date '+%H:%M:%S')]${NC} $1"; }
ok()   { echo -e "${GREEN}  ✓${NC} $1"; }
fail() { echo -e "${RED}  ✗${NC} $1"; }
warn() { echo -e "${YELLOW}  ⚠${NC} $1"; }

usage() {
    cat << 'USAGE'
ABINAWA Canary Deployment

Usage: ./canary-deploy.sh <command>

Commands:
  start    — Deploy new version to canary (1% traffic)
  promote  — Promote canary to full production
  rollback — Rollback canary, restore previous version
  weight   — Set traffic weight: ./canary-deploy.sh weight 25
  status   — Show canary status
  abort    — Abort canary, redirect all traffic to stable
USAGE
    exit 1
}

get_canary_state() {
    if [ -f "$CANARY_STATE_FILE" ]; then
        source "$CANARY_STATE_FILE"
    else
        CANARY_ACTIVE=false
        CANARY_VERSION=""
        CANARY_WEIGHT=0
        CANARY_STARTED=""
        CANARY_METRICS_PASS=0
        CANARY_METRICS_FAIL=0
    fi
}

save_canary_state() {
    cat > "$CANARY_STATE_FILE" << EOF
CANARY_ACTIVE=$CANARY_ACTIVE
CANARY_VERSION="$CANARY_VERSION"
CANARY_WEIGHT=$CANARY_WEIGHT
CANARY_STARTED="$CANARY_STARTED"
CANARY_METRICS_PASS=$CANARY_METRICS_PASS
CANARY_METRICS_FAIL=$CANARY_METRICS_FAIL
EOF
    ok "Canary state saved (weight: ${CANARY_WEIGHT}%)"
}

set_canary_weight() {
    local weight="$1"
    echo "$weight" > "$CANARY_WEIGHT_FILE"
    
    # Update nginx canary upstream weight
    # This requires nginx reload or dynamic reconfiguration
    if command -v systemctl &>/dev/null && systemctl is-active --quiet nginx; then
        # For nginx with upstream_conf module (dynamic reconfiguration):
        # curl "http://127.0.0.1:8080/upstream_conf?upstream=abinawa_canary&server=127.0.0.1:3003&weight=$weight"
        
        # Fallback: env-based template reload
        export CANARY_WEIGHT="$weight"
        envsubst '${CANARY_WEIGHT}' < /etc/nginx/upstream/blue-green-upstream.conf.template > /etc/nginx/upstream/blue-green-upstream.conf
        nginx -s reload
    fi
    
    CANARY_WEIGHT="$weight"
    log "Canary weight set to ${weight}%"
}

check_canary_health() {
    local code
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${CANARY_PORT}/api/health" 2>/dev/null || echo "000")
    
    if [ "$code" = "200" ]; then
        # Check response time
        local response_time
        response_time=$(curl -s -o /dev/null -w '%{time_total}' "http://127.0.0.1:${CANARY_PORT}/api/health" 2>/dev/null || echo "999")
        
        if (echo "$response_time < 2.0" | bc -l 2>/dev/null); then
            CANARY_METRICS_PASS=$((CANARY_METRICS_PASS + 1))
            return 0
        else
            warn "Canary response time too high: ${response_time}s"
            CANARY_METRICS_FAIL=$((CANARY_METRICS_FAIL + 1))
            return 1
        fi
    else
        CANARY_METRICS_FAIL=$((CANARY_METRICS_FAIL + 1))
        return 1
    fi
}

monitor_canary() {
    local duration="${1:-300}"  # 5 min default monitoring
    local error_threshold="${2:-5}"  # Max consecutive failures
    local errors=0
    
    log "Monitoring canary for ${duration}s (error threshold: $error_threshold)..."
    
    for ((i=0; i<duration; i+=10)); do
        sleep 10
        
        if check_canary_health; then
            errors=0
            local progress=$((i * 100 / duration))
            echo -ne "\r  Monitoring: ${progress}% | errors: $errors | passed: ${CANARY_METRICS_PASS}"
        else
            errors=$((errors + 1))
            echo -ne "\r  Monitoring: ${progress}% | errors: $errors/${error_threshold} "
            if [ "$errors" -ge "$error_threshold" ]; then
                echo ""
                warn "Error threshold reached — initiating rollback"
                auto_rollback
                return 1
            fi
        fi
        
        save_canary_state
    done
    
    echo ""
    ok "Canary monitoring passed: ${CANARY_METRICS_PASS} checks OK, ${CANARY_METRICS_FAIL} failures"
    return 0
}

auto_rollback() {
    warn "=== AUTO-ROLLBACK INITIATED ==="
    set_canary_weight 0
    docker stop "abinawa-app-canary" 2>/dev/null || true
    docker rm "abinawa-app-canary" 2>/dev/null || true
    CANARY_ACTIVE=false
    save_canary_state
    
    # Notify
    if command -v curl &>/dev/null && [ -n "${SLACK_WEBHOOK:-}" ]; then
        curl -s -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"🚨 ABINAWA Canary auto-rolled back due to health check failures ($CANARY_METRICS_FAIL errors)\"}" \
            "$SLACK_WEBHOOK" 2>/dev/null || true
    fi
    
    fail "Canary rolled back — stable version restored"
}

cmd_start() {
    local tag="${1:-canary}"
    
    get_canary_state
    if [ "$CANARY_ACTIVE" = "true" ]; then
        warn "Canary already active (version: $CANARY_VERSION). Rollback first."
        exit 1
    fi
    
    log "=== CANARY DEPLOYMENT START ==="
    
    # Build canary image
    docker build \
        -f apps/web/Dockerfile \
        -t "ghcr.io/abinawa/web:${tag}" \
        .
    
    # Start canary instance on port 3003
    docker stop "abinawa-app-canary" 2>/dev/null || true
    docker rm "abinawa-app-canary" 2>/dev/null || true
    
    docker run -d \
        --name "abinawa-app-canary" \
        --hostname "abinawa-app-canary" \
        --restart unless-stopped \
        --network abinawa-backend \
        -p "127.0.0.1:${CANARY_PORT}:3000" \
        -e PORT=3000 \
        -e HOSTNAME=0.0.0.0 \
        -e NODE_ENV=production \
        -e NEXT_TELEMETRY_DISABLED=1 \
        --env-file /var/www/abinawa-store/.env.production \
        --memory 1g --cpus 2 \
        --health-cmd "node -e \"fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\"" \
        --health-interval 10s --health-retries 3 --health-start-period 30s \
        --log-driver json-file --log-opt max-size=10m --log-opt max-file=5 \
        "ghcr.io/abinawa/web:${tag}"
    
    # Wait for health
    for i in $(seq 1 30); do
        if curl -sf "http://127.0.0.1:${CANARY_PORT}/api/health" >/dev/null 2>&1; then
            ok "Canary healthy on port $CANARY_PORT"
            break
        fi
        if [ "$i" -eq 30 ]; then
            fail "Canary failed to start"
            exit 1
        fi
        sleep 2
    done
    
    # Route 1% traffic to canary
    set_canary_weight 1
    
    CANARY_ACTIVE=true
    CANARY_VERSION="$tag"
    CANARY_STARTED="$(date -Iseconds)"
    CANARY_METRICS_PASS=0
    CANARY_METRICS_FAIL=0
    save_canary_state
    
    log "Canary active at 1% traffic. Monitoring..."
    
    # Monitor and auto-progress
    if monitor_canary 300 5; then
        # Auto-increase to 5%
        log "Step 1 passed. Increasing to 5%..."
        set_canary_weight 5
        monitor_canary 300 5
        
        # Auto-increase to 25%
        log "Step 2 passed. Increasing to 25%..."
        set_canary_weight 25
        monitor_canary 600 5
        
        log "Canary stable at 25%. Run 'promote' to make it full production."
    fi
}

cmd_promote() {
    get_canary_state
    if [ "$CANARY_ACTIVE" != "true" ]; then
        warn "No active canary to promote"
        exit 1
    fi
    
    log "=== PROMOTING CANARY TO FULL PRODUCTION ==="
    
    # Route all traffic away from canary
    set_canary_weight 0
    
    # Deploy canary version to inactive blue-green
    bash "$SCRIPT_DIR/blue-green-deploy.sh" deploy "${CANARY_VERSION}"
    
    # Stop canary
    docker stop "abinawa-app-canary" 2>/dev/null || true
    docker rm "abinawa-app-canary" 2>/dev/null || true
    
    CANARY_ACTIVE=false
    save_canary_state
    
    ok "Canary promoted to production"
}

cmd_rollback() {
    get_canary_state
    auto_rollback
    ok "Canary rollback complete"
}

cmd_weight() {
    local weight="${1:-}"
    if [ -z "$weight" ]; then
        get_canary_state
        echo "Current canary weight: ${CANARY_WEIGHT}%"
        return
    fi
    if [ "$weight" -lt 0 ] || [ "$weight" -gt 100 ]; then
        fail "Weight must be 0-100"
        exit 1
    fi
    set_canary_weight "$weight"
    get_canary_state
    CANARY_WEIGHT="$weight"
    save_canary_state
}

cmd_status() {
    get_canary_state
    echo ""
    echo "╔══════════════════════════════════════════╗"
    echo "║     ABINAWA Canary Status                ║"
    echo "╠══════════════════════════════════════════╣"
    if [ "$CANARY_ACTIVE" = "true" ]; then
        echo "║  Status:    ACTIVE                        ║"
        echo "║  Version:   $(printf '%-28s' "${CANARY_VERSION}")║"
        echo "║  Weight:    $(printf '%-5s' "${CANARY_WEIGHT}%")                          ║"
        echo "║  Started:   $(printf '%-28s' "${CANARY_STARTED}")║"
        echo "║  Checks:    $(printf '%-3s' "$CANARY_METRICS_PASS") pass / $(printf '%-3s' "$CANARY_METRICS_FAIL") fail              ║"
    else
        echo "║  Status:    INACTIVE                      ║"
    fi
    echo "╚══════════════════════════════════════════╝"
    
    local code
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${CANARY_PORT}/api/health" 2>/dev/null || echo "000")
    echo "  Canary port $CANARY_PORT: HTTP $code"
    
    if [ -f "$CANARY_WEIGHT_FILE" ]; then
        echo "  Traffic weight: $(cat "$CANARY_WEIGHT_FILE")%"
    fi
}

main() {
    local command="${1:-status}"
    shift 2>/dev/null || true
    
    # Ensure we're in project directory
    cd /var/www/abinawa-store
    
    case "$command" in
        start)    cmd_start "${1:-canary}" ;;
        promote)  cmd_promote ;;
        rollback) cmd_rollback ;;
        abort)    auto_rollback ;;
        weight)   cmd_weight "${1:-}" ;;
        status)   cmd_status ;;
        *)        usage ;;
    esac
}

main "$@"
