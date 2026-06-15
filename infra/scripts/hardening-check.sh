#!/bin/bash
# =============================================================================
# ABINAWA — Production Hardening & Security Audit
# Checks: OS hardening, nginx security, Docker security, network, secrets
# =============================================================================

set -euo pipefail

PASS=0; FAIL=0; WARN=0; INFO=0
color() { printf '\033[%sm%s\033[0m' "$1" "$2"; }
green()  { color '32' "$1"; }; red() { color '31' "$1"; }
yellow() { color '33' "$1"; }; dim() { color '2' "$1"; }

check() {
    local severity="$1" label="$2"
    if [ "$severity" = "pass" ]; then ((PASS++)); echo -e "  $(green '✓') $label"; fi
    if [ "$severity" = "fail" ]; then ((FAIL++)); echo -e "  $(red '✗') $label"; fi
    if [ "$severity" = "warn" ]; then ((WARN++)); echo -e "  $(yellow '⚠') $label"; fi
    if [ "$severity" = "info" ]; then ((INFO++)); echo -e "  $(dim '→') $label"; fi
}

header() { echo -e "\n$(dim '═══ '$1' ═══')"; }

echo "═══════════════════════════════════════════════════════════════"
echo "  ABINAWA — Production Hardening Security Audit"
echo "  $(date)"
echo "═══════════════════════════════════════════════════════════════"

# ── 1. OS Hardening ────────────────────────────────────────────────
header '1. OS Hardening'

# Kernel hardening
if sysctl kernel.randomize_va_space 2>/dev/null | grep -q 2; then
    check pass "ASLR enabled (kernel.randomize_va_space = 2)"
else
    check fail "ASLR not enabled"
fi

if sysctl net.ipv4.tcp_syncookies 2>/dev/null | grep -q 1; then
    check pass "TCP SYN cookies enabled"
else
    check fail "TCP SYN cookies disabled"
fi

if sysctl net.ipv4.conf.all.rp_filter 2>/dev/null | grep -q 1; then
    check pass "Reverse path filtering enabled"
fi

if sysctl net.ipv4.conf.all.accept_redirects 2>/dev/null | grep -q 0; then
    check pass "ICMP redirects disabled"
else
    check fail "ICMP redirects accepted"
fi

if [ -f /etc/security/limits.conf ] && grep -q "hard core 0" /etc/security/limits.conf 2>/dev/null; then
    check pass "Core dumps disabled"
fi

# SSH hardening
if [ -f /etc/ssh/sshd_config ]; then
    grep -q "PermitRootLogin no" /etc/ssh/sshd_config && check pass "SSH root login disabled" || check fail "SSH root login enabled"
    grep -q "PasswordAuthentication no" /etc/ssh/sshd_config && check pass "SSH password auth disabled" || check warn "SSH password auth enabled"
    grep -q "Protocol 2" /etc/ssh/sshd_config && check pass "SSH protocol 2" || check fail "SSH using protocol 1"
    grep -q "MaxAuthTries.*[0-9]" /etc/ssh/sshd_config && check pass "SSH max auth tries limited" || check warn "SSH max auth tries not set"
fi

# Failed login attempts
if [ -f /etc/pam.d/common-auth ] && grep -q "deny=5" /etc/pam.d/common-auth 2>/dev/null; then
    check pass "PAM lockout configured"
fi

# ── 2. User & Permissions ──────────────────────────────────────────
header '2. User & Permissions'

if id abinawa &>/dev/null; then
    check pass "Application user 'abinawa' exists"
    if [ "$(id -u abinawa)" -lt 1000 ]; then
        check warn "Application user UID < 1000 (system user)"
    fi
else
    check fail "Application user 'abinawa' not found"
fi

if [ "$(stat -c %a /var/www/abinawa-store 2>/dev/null)" = "755" ]; then
    check pass "App directory permissions 755"
else
    check warn "App directory permissions: $(stat -c %a /var/www/abinawa-store 2>/dev/null || echo 'N/A')"
fi

if [ -f /var/www/abinawa-store/.env.production ]; then
    if [ "$(stat -c %a /var/www/abinawa-store/.env.production)" = "600" ]; then
        check pass "Env file permissions 600"
    else
        check fail "Env file permissions: $(stat -c %a /var/www/abinawa-store/.env.production) (should be 600)"
    fi
fi

# World-writable files
if find /etc/nginx -perm -o+w -type f 2>/dev/null | grep -q .; then
    check fail "World-writable nginx config files found"
else
    check pass "No world-writable nginx config files"
fi

# ── 3. Network Security ────────────────────────────────────────────
header '3. Network Security'

if command -v ufw &>/dev/null; then
    if ufw status verbose | grep -q "Status: active"; then
        check pass "UFW firewall active"
        ufw status numbered | grep -q "22/tcp" && check pass "Port 22 (SSH) allowed"
        ufw status numbered | grep -q "80/tcp" && check pass "Port 80 (HTTP) allowed"
        ufw status numbered | grep -q "443/tcp" && check pass "Port 443 (HTTPS) allowed"
        local open_ports
        open_ports=$(ufw status numbered | grep -cE "ALLOW IN" || true)
        if [ "$open_ports" -le 5 ]; then
            check pass "Only $open_ports ports open (minimal surface)"
        fi
    else
        check fail "UFW not active"
    fi
else
    check fail "UFW not installed"
fi

if command -v fail2ban-client &>/dev/null; then
    if fail2ban-client status 2>/dev/null | grep -q "Jail list"; then
        check pass "Fail2ban active"
        local jails
        jails=$(fail2ban-client status 2>/dev/null | grep "Jail list" | sed 's/.*:\s*//' | tr ',' ' ')
        check info "Fail2ban jails: $jails"
    else
        check warn "Fail2ban installed but no jails active"
    fi
else
    check warn "Fail2ban not installed"
fi

# Listening ports
check info "Listening ports (public):"
ss -tlnp 4 2>/dev/null | grep -v '127.0.0.1\|::1:' | awk '{print "    " $4}' | while read -r line; do
    if [ -n "$line" ]; then
        check warn "PUBLIC: $line"
    fi
done

# ── 4. Nginx Security ──────────────────────────────────────────────
header '4. Nginx Security'

if command -v nginx &>/dev/null; then
    if nginx -t 2>&1 | grep -q "syntax is ok"; then
        check pass "Nginx configuration valid"
    else
        check fail "Nginx configuration invalid"
    fi
    
    # Check security headers
    local headers
    headers=$(curl -sI "https://www.abinawa-store.com" 2>/dev/null || true)
    echo "$headers" | grep -qi "strict-transport-security" && check pass "HSTS header present" || check fail "HSTS header missing"
    echo "$headers" | grep -qi "x-content-type-options" && check pass "X-Content-Type-Options header present" || check fail "X-Content-Type-Options header missing"
    echo "$headers" | grep -qi "x-frame-options" && check pass "X-Frame-Options header present" || check fail "X-Frame-Options header missing"
    echo "$headers" | grep -qi "content-security-policy" && check pass "CSP header present" || check warn "CSP header missing"
    echo "$headers" | grep -qi "referrer-policy" && check pass "Referrer-Policy header present" || check fail "Referrer-Policy header missing"
    echo "$headers" | grep -qi "permissions-policy" && check pass "Permissions-Policy header present" || check warn "Permissions-Policy header missing"
    ! echo "$headers" | grep -qi "server: nginx" && check pass "Server header hidden" || check warn "Server header exposed"
    ! echo "$headers" | grep -qi "x-powered-by" && check pass "X-Powered-By header hidden" || check warn "X-Powered-By header exposed"
fi

# ── 5. Docker Security ─────────────────────────────────────────────
header '5. Docker Security'

if command -v docker &>/dev/null; then
    if docker info 2>/dev/null | grep -q "Username"; then
        check pass "Docker logged into registry"
    fi
    
    # Running containers
    local containers
    containers=$(docker ps --filter "name=abinawa" --format '{{.Names}}' 2>/dev/null | tr '\n' ' ')
    check info "Running containers: $containers"
    
    # Check for privileged containers
    local privileged
    privileged=$(docker inspect $(docker ps -q) --format '{{.Name}} {{.HostConfig.Privileged}}' 2>/dev/null | grep true || true)
    if [ -n "$privileged" ]; then
        check warn "Privileged containers: $privileged"
    else
        check pass "No privileged containers"
    fi
    
    # Check for host network
    local host_net
    host_net=$(docker inspect $(docker ps -q) --format '{{.Name}} {{.HostConfig.NetworkMode}}' 2>/dev/null | grep host || true)
    if [ -n "$host_net" ]; then
        check warn "Containers using host network: $host_net"
    fi
    
    # Docker daemon config
    if [ -f /etc/docker/daemon.json ]; then
        grep -q "icc.*false" /etc/docker/daemon.json && check pass "Docker inter-container communication disabled" || check info "Docker ICC: default (enabled)"
        grep -q "live-restore" /etc/docker/daemon.json && check pass "Docker live-restore enabled" || check warn "Docker live-restore not configured"
        grep -q "userland-proxy.*false" /etc/docker/daemon.json && check pass "Docker userland proxy disabled" || check info "Docker userland proxy: default"
        grep -q "no-new-privileges" /etc/docker/daemon.json && check pass "No new privileges enabled" || check warn "No new privileges not configured"
    else
        check warn "Docker daemon.json not found"
    fi
fi

# ── 6. Secrets Management ──────────────────────────────────────────
header '6. Secrets & Credentials'

if command -v vault &>/dev/null; then
    if VAULT_ADDR="${VAULT_ADDR:-}" vault status &>/dev/null; then
        check pass "Vault accessible"
        vault status 2>/dev/null | grep -q "Sealed.*false" && check pass "Vault unsealed" || check fail "Vault sealed"
    else
        check warn "Vault not accessible or not configured"
    fi
else
    check warn "Vault CLI not installed"
fi

# Check for hardcoded secrets in nginx configs
local secrets_found
secrets_found=$(grep -rl "sk_live\|pk_live\|AKIA\|password\|secret\|PRIVATE KEY" /etc/nginx 2>/dev/null || true)
if [ -z "$secrets_found" ]; then
    check pass "No hardcoded secrets in nginx configs"
else
    check fail "Hardcoded secrets found: $secrets_found"
fi

# ~/.aws credentials
if [ -f ~/.aws/credentials ]; then
    check warn "AWS credentials file present (~/.aws/credentials)"
fi

# ── 7. System Updates ─────────────────────────────────────────────
header '7. System Updates'

if command -v unattended-upgrades &>/dev/null; then
    check pass "Unattended upgrades installed"
    dpkg -l unattended-upgrades 2>/dev/null | grep -q "^ii" && check info "Auto security updates configured"
else
    check warn "Unattended upgrades not installed (recommended)"
fi

local updates
updates=$(apt-get -s upgrade 2>/dev/null | grep -c "upgraded" || true)
if [ "$updates" -le 1 ]; then
    check pass "System packages up to date"
else
    check warn "$updates packages need updating"
fi

# ── 8. Monitoring & Observability ─────────────────────────────────
header '8. Monitoring & Observability'

if curl -sf http://localhost:9090/-/healthy 2>/dev/null >/dev/null; then
    check pass "Prometheus running"
else
    check warn "Prometheus not accessible"
fi

if curl -sf http://localhost:3001/api/health 2>/dev/null >/dev/null; then
    check pass "Grafana running"
else
    check warn "Grafana not accessible"
fi

if curl -sf http://localhost:3100/ready 2>/dev/null >/dev/null; then
    check pass "Loki running"
else
    check warn "Loki not accessible"
fi

# ── 9. Backup Verification ─────────────────────────────────────────
header '9. Backup & Disaster Recovery'

if [ -d /backup/abinawa ]; then
    check pass "Backup directory exists"
    local backup_count
    backup_count=$(find /backup/abinawa -maxdepth 1 -type d -name "20*" 2>/dev/null | wc -l)
    if [ "$backup_count" -gt 0 ]; then
        check pass "Backups exist ($backup_count backup(s))"
        local latest_backup
        latest_backup=$(find /backup/abinawa -maxdepth 1 -type d -name "20*" -printf '%T@ %p\n' 2>/dev/null | sort -rn | head -1 | cut -d' ' -f2-)
        check info "Latest backup: $latest_backup"
    else
        check warn "No backups found"
    fi
else
    check warn "Backup directory not found"
fi

if crontab -l 2>/dev/null | grep -q "backup"; then
    check pass "Backup cron job configured"
else
    check warn "No backup cron jobs found"
fi

# ── Summary ────────────────────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "  Results:"
echo "    $(green "$PASS passed") | $(red "$FAIL failed") | $(yellow "$WARN warnings") | $INFO info"
echo "═══════════════════════════════════════════════════════════════"

exit $FAIL
