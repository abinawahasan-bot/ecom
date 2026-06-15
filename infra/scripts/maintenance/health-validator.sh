#!/bin/bash
# =============================================================================
# ABINAWA — Continuous Health Validator
# Runs every 30s via systemd timer, reports to Prometheus
# =============================================================================

set -euo pipefail

METRICS_FILE="/var/lib/node_exporter/textfile/abinawa-health.prom"
mkdir -p "$(dirname "$METRICS_FILE")"

# Collect metrics
check_url() {
    local url="$1" metric="$2"
    local start end code duration
    start=$(date +%s%N)
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" 2>/dev/null || echo "000")
    end=$(date +%s%N)
    duration=$(( (end - start) / 1000000 ))  # ms
    
    echo "abinawa_health{url=\"$url\"} $code"
    echo "abinawa_health_duration_ms{url=\"$url\"} $duration"
    echo "abinawa_health_up{url=\"$url\"} $([ "$code" = "200" ] && echo 1 || echo 0)"
}

{
    echo "# HELP abinawa_health HTTP status codes from health checks"
    echo "# TYPE abinawa_health gauge"
    echo "# HELP abinawa_health_duration_ms Response time in ms"
    echo "# TYPE abinawa_health_duration_ms gauge"
    echo "# HELP abinawa_health_up 1 if healthy, 0 if not"
    echo "# TYPE abinawa_health_up gauge"
    
    check_url "http://127.0.0.1:3000/api/health" "app_3000"
    check_url "http://127.0.0.1:3001/api/health" "app_3001"
    check_url "http://127.0.0.1:3002/api/health" "app_3002"
    check_url "https://www.abinawa-store.com/api/health" "production"
    check_url "https://abinawa-store.com/api/health" "apex_redirect"
    
    # Docker container states
    docker ps --filter "name=abinawa" --format 'abinawa_container{name="{{.Names}}",status="{{.Status}}"} 1' 2>/dev/null || true
    
} > "$METRICS_FILE.tmp"
mv "$METRICS_FILE.tmp" "$METRICS_FILE"
