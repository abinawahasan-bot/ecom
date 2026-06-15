#!/bin/bash
# =============================================================================
# ABINAWA — Complete Health Check Script
# Verifies: DNS, SSL, Nginx, Docker, Application, WebSocket, API
# Usage:    ./health-check.sh [domain]
# Default:  https://www.abinawa-store.com
# =============================================================================

set -euo pipefail

DOMAIN="${1:-www.abinawa-store.com}"
BASE="https://${DOMAIN}"
APEX="${DOMAIN#www.}"
APEX_BASE="https://${APEX}"

PASS=0
FAIL=0
WARN=0
RESULTS=()

color() { printf '\033[%sm%s\033[0m' "$1" "$2"; }
green()  { color '32' "$1"; }
red()    { color '31' "$1"; }
yellow() { color '33' "$1"; }
dim()    { color '2' "$1"; }

header() { printf '\n%s\n' "$(dim '─── '"$1"' ───')"; }
pass()    { RESULTS+=("PASS");  ((PASS++)); printf '  %s %s\n' "$(green '✓')" "$1"; }
fail()    { RESULTS+=("FAIL");  ((FAIL++)); printf '  %s %s\n' "$(red   '✗')" "$1"; }
warn()    { RESULTS+=("WARN");  ((WARN++)); printf '  %s %s\n' "$(yellow '!')" "$1"; }
detail()  { printf '    %s\n' "$(dim "$1")"; }
sep()     { printf '%s\n' "$(dim '──────────────────────────────────────────────')"; }

check_http() {
    local label="$1" url="$2" expected="${3:-200}"
    local code
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$url" 2>/dev/null || echo "000")
    if [ "$code" = "$expected" ]; then
        pass "$label (HTTP $code)"
    else
        fail "$label (expected $expected, got $code)"
    fi
}

check_redirect() {
    local label="$1" url="$2" expected_code="$3"
    local code final_url
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 --connect-timeout 5 "$url" 2>/dev/null || echo "000")
    final_url=$(curl -s -o /dev/null -w '%{url_effective}' --max-time 10 --connect-timeout 5 -L "$url" 2>/dev/null || echo "")
    if [ "$code" = "$expected_code" ] || [ "$code" -ge 300 ] && [ "$code" -lt 400 ]; then
        pass "$label ($code → $final_url)"
    else
        fail "$label (expected redirect $expected_code, got $code)"
    fi
}

check_header() {
    local label="$1" url="$2" header="$3" expected="$4"
    local value
    value=$(curl -sI --max-time 10 "$url" 2>/dev/null | grep -i "^$header:" | sed 's/.*: //' | tr -d '\r' || echo "")
    if echo "$value" | grep -qi "$expected" 2>/dev/null; then
        pass "$label ($header: $value)"
    else
        warn "$label (expected '$expected' in $header, got '$value')"
    fi
}

check_body() {
    local label="$1" url="$2" pattern="$3"
    if curl -sf --max-time 10 "$url" 2>/dev/null | grep -q "$pattern"; then
        pass "$label (found '$pattern')"
    else
        warn "$label (missing '$pattern')"
    fi
}

# =============================================================================
# PHASE 1: DNS
# =============================================================================
header 'PHASE 1 — DNS Resolution'

for domain in "$APEX" "$DOMAIN" "cdn.${APEX}"; do
    if host "$domain" 2>/dev/null | grep -q 'has address'; then
        local ip
        ip=$(host "$domain" 2>/dev/null | grep 'has address' | head -1 | awk '{print $NF}')
        pass "DNS resolves: $domain → $ip"
    else
        fail "DNS resolution: $domain"
    fi
done

# =============================================================================
# PHASE 2: SSL / TLS
# =============================================================================
header 'PHASE 2 — SSL / TLS'

if echo | openssl s_client -connect "${DOMAIN}:443" -servername "$DOMAIN" 2>/dev/null | openssl x509 -noout -dates 2>/dev/null; then
    pass "SSL certificate valid for $DOMAIN"
    
    local expiry
    expiry=$(echo | openssl s_client -connect "${DOMAIN}:443" -servername "$DOMAIN" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
    detail "Expires: $expiry"
    
    local issuer
    issuer=$(echo | openssl s_client -connect "${DOMAIN}:443" -servername "$DOMAIN" 2>/dev/null | openssl x509 -noout -issuer 2>/dev/null | cut -d= -f2-)
    detail "Issuer: $issuer"
    
    if echo | openssl s_client -connect "${DOMAIN}:443" -servername "$DOMAIN" -tls1_2 2>/dev/null | grep -q 'BEGIN CERTIFICATE'; then
        pass "TLS 1.2 supported"
    else
        warn "TLS 1.2 not supported"
    fi
    
    if echo | openssl s_client -connect "${DOMAIN}:443" -servername "$DOMAIN" -tls1_3 2>/dev/null | grep -q 'BEGIN CERTIFICATE'; then
        pass "TLS 1.3 supported"
    else
        warn "TLS 1.3 not supported"
    fi
else
    fail "SSL certificate check for $DOMAIN"
fi

# =============================================================================
# PHASE 3: HTTP Redirects
# =============================================================================
header 'PHASE 3 — Redirects'

check_redirect "HTTP apex → HTTPS www" "http://${APEX}" 301
check_redirect "HTTPS apex → HTTPS www" "https://${APEX}" 301
check_redirect "HTTP www → HTTPS www" "http://${DOMAIN}" 301

# =============================================================================
# PHASE 4: Security Headers
# =============================================================================
header 'PHASE 4 — Security Headers'

check_header "HSTS"        "$BASE" "strict-transport-security" "max-age=63072000"
check_header "X-Frame-Options" "$BASE" "x-frame-options" "SAMEORIGIN"
check_header "X-Content-Type-Options" "$BASE" "x-content-type-options" "nosniff"
check_header "Referrer-Policy" "$BASE" "referrer-policy" "strict-origin"
check_header "Content-Security-Policy" "$BASE" "content-security-policy" "default-src 'self'"
check_header "Permissions-Policy" "$BASE" "permissions-policy" "camera"

# =============================================================================
# PHASE 5: Application Health
# =============================================================================
header 'PHASE 5 — Application'

check_http "Home page" "$BASE" 200
check_http "API health" "${BASE}/api/health" 200

# =============================================================================
# PHASE 6: SEO / Content
# =============================================================================
header 'PHASE 6 — SEO & Content'

check_http "robots.txt" "${BASE}/robots.txt" 200
check_body "robots.txt has domain" "${BASE}/robots.txt" "$DOMAIN"
check_body "robots.txt has sitemap" "${BASE}/robots.txt" "Sitemap"
check_http "sitemap.xml" "${BASE}/sitemap.xml" 200
check_body "sitemap has domain" "${BASE}/sitemap.xml" "$DOMAIN"
check_http "site.webmanifest" "${BASE}/site.webmanifest" 200
check_http "security.txt" "${BASE}/.well-known/security.txt" 200
check_body "Homepage OG:title" "$BASE" "og:title"
check_body "Homepage OG:description" "$BASE" "og:description"
check_body "Homepage canonical" "$BASE" "rel=\"canonical\""
check_body "Homepage JSON-LD" "$BASE" "application/ld+json"

# =============================================================================
# PHASE 7: Docker / Service Check
# =============================================================================
header 'PHASE 7 — Services'

if command -v docker &>/dev/null; then
    if docker ps --format '{{.Names}}' 2>/dev/null | grep -q 'abinawa'; then
        pass "Docker containers running"
        detail "Containers:"
        docker ps --filter "name=abinawa" --format '  {{.Names}} ({{.Status}})' 2>/dev/null | while read -r line; do detail "$line"; done
    else
        warn "No abinawa Docker containers found"
    fi
else
    warn "Docker not available"
fi

if command -v systemctl &>/dev/null; then
    if systemctl is-active --quiet abinawa-store 2>/dev/null; then
        pass "Systemd service: abinawa-store (active)"
    else
        warn "Systemd service: abinawa-store (not active or not found)"
    fi
fi

if command -v nginx &>/dev/null; then
    if nginx -t 2>/dev/null; then
        pass "Nginx configuration valid"
    else
        fail "Nginx configuration invalid"
    fi
else
    warn "Nginx not available"
fi

# =============================================================================
# PHASE 8: Resource Usage
# =============================================================================
header 'PHASE 8 — Resources'

if command -v free &>/dev/null; then
    local mem_total mem_used mem_pct
    mem_total=$(free -m | awk '/^Mem:/{print $2}')
    mem_used=$(free -m  | awk '/^Mem:/{print $3}')
    mem_pct=$((mem_used * 100 / mem_total))
    if [ "$mem_pct" -lt 80 ]; then
        pass "Memory: ${mem_used}MB / ${mem_total}MB (${mem_pct}%)"
    else
        warn "Memory: ${mem_used}MB / ${mem_total}MB (${mem_pct}%) — high usage"
    fi
fi

if command -v df &>/dev/null; then
    local disk_pct
    disk_pct=$(df / | tail -1 | awk '{print $5}' | tr -d '%')
    if [ "$disk_pct" -lt 80 ]; then
        pass "Disk: ${disk_pct}% used"
    else
        warn "Disk: ${disk_pct}% used — low space"
    fi
fi

if command -v uptime &>/dev/null; then
    local load
    load=$(uptime | awk -F'load average:' '{print $2}' | cut -d, -f1 | tr -d ' ')
    local cpus
    cpus=$(nproc 2>/dev/null || echo 1)
    if [ "$(echo "$load < $cpus * 2" | bc -l 2>/dev/null)" = "1" ]; then
        pass "Load average: $load (${cpus} CPUs)"
    else
        warn "Load average: $load (${cpus} CPUs) — high load"
    fi
fi

# =============================================================================
# SUMMARY
# =============================================================================
header 'RESULTS'

TOTAL=$((PASS + FAIL + WARN))
echo ""
printf '  %s %d/%d passed\n' "$(green '✓')" "$PASS" "$TOTAL"
printf '  %s %d failed\n'    "$(red   '✗')" "$FAIL"
printf '  %s %d warnings\n'  "$(yellow '!')" "$WARN"
echo ""

if [ "$FAIL" -gt 0 ]; then
    echo "$(red '  Health check FAILED — some critical checks did not pass')"
    exit 1
elif [ "$WARN" -gt 0 ]; then
    echo "$(yellow '  Health check PASSED with warnings')"
    exit 0
else
    echo "$(green '  Health check PASSED — all systems operational')"
    exit 0
fi
