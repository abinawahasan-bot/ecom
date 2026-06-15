#!/bin/bash
# =============================================================================
# ABINAWA — Complete Enterprise Ultra Server Setup
# Ubuntu 24.04 LTS — One-command infrastructure bootstrap
# =============================================================================

set -euo pipefail

DOMAIN="${DOMAIN:-abinawa-store.com}"
WWW_DOMAIN="${WWW_DOMAIN:-www.abinawa-store.com}"
EMAIL="${EMAIL:-admin@abinawa-store.com}"
SERVER_IP="${SERVER_IP:-$(curl -s https://api.ipify.org || echo 'YOUR_SERVER_IP')}"
REDIS_PASSWORD="${REDIS_PASSWORD:-$(openssl rand -hex 24)}"
GRAFANA_PASSWORD="${GRAFANA_PASSWORD:-$(openssl rand -base64 24)}"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${CYAN}[$(date '+%H:%M:%S')]${NC} $1"; }
ok()   { echo -e "${GREEN}  ✓${NC} $1"; }
fail() { echo -e "${RED}  ✗${NC} $1"; }

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║        ABINAWA Enterprise Ultra Setup                       ║"
echo "║        Domain: $WWW_DOMAIN"
echo "║        Server: $SERVER_IP"
echo "╚══════════════════════════════════════════════════════════════╝"

# ─── Phase 1: System ──────────────────────────────────────────────────
log "Phase 1: System Update & Hardening"
apt-get update -qq && apt-get upgrade -y -qq
apt-get install -y -qq \
    curl wget gnupg software-properties-common ca-certificates \
    lsb-release ufw fail2ban logrotate htop iotop iftop \
    net-tools dnsutils jq unzip gzip zstd \
    build-essential git rsync openssl

# Kernel hardening
cat >> /etc/sysctl.d/99-abinawa.conf << 'SYSCTL'
# ABINAWA Kernel Hardening
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_tw_reuse = 1
net.ipv4.tcp_fin_timeout = 15
net.ipv4.tcp_keepalive_time = 300
net.ipv4.tcp_keepalive_intvl = 15
net.ipv4.tcp_keepalive_probes = 5
net.ipv4.tcp_max_syn_backlog = 65535
net.core.somaxconn = 65535
net.core.netdev_max_backlog = 65535
net.ipv4.ip_local_port_range = 1024 65535
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.secure_redirects = 0
net.ipv4.conf.default.secure_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0
net.ipv4.icmp_echo_ignore_all = 0
net.ipv4.icmp_ignore_bogus_error_responses = 1
kernel.randomize_va_space = 2
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
kernel.printk = 3 3 3 3
kernel.unprivileged_bpf_disabled = 1
net.core.bpf_jit_harden = 2
SYSCTL
sysctl -p /etc/sysctl.d/99-abinawa.conf
ok "Kernel hardened"

# ─── Phase 2: Node.js ─────────────────────────────────────────────────
log "Phase 2: Node.js ${NODE_VERSION:-24}"
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt-get install -y -qq nodejs
npm install -g pnpm@9.12.0
corepack enable
ok "Node.js $(node -v) + pnpm $(pnpm -v)"

# ─── Phase 3: Docker ──────────────────────────────────────────────────
log "Phase 3: Docker ${DOCKER_VERSION:-latest}"
curl -fsSL https://get.docker.com | bash
systemctl enable --now docker

# Docker daemon hardening
cat > /etc/docker/daemon.json << 'DOCKERD'
{
  "exec-opts": ["native.cgroupdriver=systemd"],
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  },
  "storage-driver": "overlay2",
  "storage-opts": ["overlay2.override_kernel_check=true"],
  "icc": false,
  "live-restore": true,
  "userland-proxy": false,
  "no-new-privileges": true,
  "max-concurrent-downloads": 10,
  "max-concurrent-uploads": 10,
  "default-shm-size": "64M"
}
DOCKERD

# Docker networks
docker network create abinawa-frontend --subnet 172.28.0.0/24 2>/dev/null || true
docker network create abinawa-backend  --subnet 172.28.1.0/24 2>/dev/null || true
docker network create abinawa-cache    --subnet 172.28.3.0/24 2>/dev/null || true
docker network create abinawa-observability --subnet 172.28.10.0/24 2>/dev/null || true

systemctl restart docker
usermod -aG docker "$SUDO_USER" 2>/dev/null || true
ok "Docker $(docker --version)"

# ─── Phase 4: Nginx ──────────────────────────────────────────────────
log "Phase 4: Nginx + Brotli + HTTP/3"
apt-get install -y -qq nginx nginx-extras libnginx-mod-http-brotli
systemctl enable --now nginx

mkdir -p /etc/nginx/globals /etc/nginx/ssl /etc/nginx/upstream
mkdir -p /var/cache/nginx/abinawa_main /var/cache/nginx/abinawa_api
mkdir -p /var/www/acme /var/www/abinawa-store

# Copy configs from project
cp /var/www/abinawa-store/infra/nginx/abinawa-store.conf /etc/nginx/sites-available/
cp /var/www/abinawa-store/infra/nginx/performance.conf /etc/nginx/nginx.conf
cp /var/www/abinawa-store/infra/nginx/ssl-params.conf /etc/nginx/globals/
cp /var/www/abinawa-store/infra/nginx/security-headers.conf /etc/nginx/globals/
cp /var/www/abinawa-store/infra/nginx/gzip-params.conf /etc/nginx/globals/
cp /var/www/abinawa-store/infra/nginx/proxy-params.conf /etc/nginx/globals/
cp /var/www/abinawa-store/infra/nginx/proxy-pass-params.conf /etc/nginx/globals/
cp /var/www/abinawa-store/infra/nginx/cache-params.conf /etc/nginx/globals/
cp /var/www/abinawa-store/infra/nginx/rate-limiting.conf /etc/nginx/globals/
cp /var/www/abinawa-store/infra/nginx/upstream/blue-green-upstream.conf /etc/nginx/upstream/

ln -sf /etc/nginx/sites-available/abinawa-store.conf /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

nginx -t && systemctl reload nginx
ok "Nginx $(nginx -v 2>&1)"

# ─── Phase 5: SSL Let's Encrypt ──────────────────────────────────────
log "Phase 5: SSL / Let's Encrypt"
apt-get install -y -qq certbot python3-certbot-nginx

openssl dhparam -out /etc/nginx/ssl/dhparam.pem 4096 &
DHPID=$!

certbot certonly --webroot \
    -w /var/www/acme \
    -d "$DOMAIN" -d "$WWW_DOMAIN" \
    --email "$EMAIL" \
    --agree-tos --non-interactive || true

wait $DHPID || true

# Auto-renewal cron
cat > /etc/cron.d/certbot-renew << CRON
SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
0 3,15 * * * root certbot renew --quiet --deploy-hook "systemctl reload nginx"
CRON
chmod 644 /etc/cron.d/certbot-renew

# Generate session ticket key
openssl rand -out /etc/nginx/ssl/session-ticket.key 80 2>/dev/null || true

ok "SSL certificates configured"

# ─── Phase 6: Firewall ────────────────────────────────────────────────
log "Phase 6: UFW Firewall"
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment "SSH"
ufw limit 22/tcp comment "SSH rate-limited"
ufw allow 80/tcp  comment "HTTP"
ufw allow 443/tcp comment "HTTPS"
# Monitoring ports (internal only)
ufw allow from 172.16.0.0/12 to any port 9090 proto tcp comment "Prometheus"
ufw allow from 172.16.0.0/12 to any port 3001 proto tcp comment "Grafana"
ufw allow from 10.0.0.0/8   to any port 9090 proto tcp comment "Prometheus VPN"
ufw allow from 10.0.0.0/8   to any port 3001 proto tcp comment "Grafana VPN"
ufw --force enable
ok "UFW active — ports 22, 80, 443 open"

# ─── Phase 7: Fail2ban ───────────────────────────────────────────────
log "Phase 7: Fail2ban"
apt-get install -y -qq fail2ban
mkdir -p /etc/fail2ban
cp -r /var/www/abinawa-store/infra/security/fail2ban/* /etc/fail2ban/ 2>/dev/null || true
systemctl enable --now fail2ban
ok "Fail2ban active"

# ─── Phase 8: Logrotate ─────────────────────────────────────────────
log "Phase 8: Logrotate"
mkdir -p /var/log/abinawa
cp /var/www/abinawa-store/infra/logrotate/abinawa-store /etc/logrotate.d/ 2>/dev/null || true
logrotate -f /etc/logrotate.d/abinawa-store 2>/dev/null || true
ok "Logrotate configured"

# ─── Phase 9: Systemd Service ───────────────────────────────────────
log "Phase 9: Systemd"
id -u abinawa &>/dev/null || useradd -m -s /bin/bash -d /var/www/abinawa-store abinawa
chown -R abinawa:abinawa /var/www/abinawa-store

cp /var/www/abinawa-store/infra/systemd/abinawa-store.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable abinawa-store
ok "Systemd service installed"

# ─── Phase 10: Redis Cache ────────────────────────────────────────────
log "Phase 10: Redis Cache"
export REDIS_PASSWORD
docker compose -f /var/www/abinawa-store/infra/docker/docker-compose.redis.yml pull
docker compose -f /var/www/abinawa-store/infra/docker/docker-compose.redis.yml up -d
ok "Redis cache cluster started"

# ─── Phase 11: Docker Application ─────────────────────────────────────
log "Phase 11: Docker Application"
docker compose -f /var/www/abinawa-store/infra/docker/docker-compose.yml pull
docker compose -f /var/www/abinawa-store/infra/docker/docker-compose.yml up -d
ok "Docker application started"

# ─── Phase 12: Observability Stack ───────────────────────────────────
log "Phase 12: Observability (Prometheus + Loki + Tempo + Grafana)"
export GRAFANA_PASSWORD
docker compose -f /var/www/abinawa-store/infra/monitoring/docker-compose.observability.yml pull
docker compose -f /var/www/abinawa-store/infra/monitoring/docker-compose.observability.yml up -d
ok "Observability stack started"

# ─── Phase 13: Backup Cron ───────────────────────────────────────────
log "Phase 13: Backup"
mkdir -p /backup/abinawa
chmod 750 /backup/abinawa
bash /var/www/abinawa-store/infra/backup/install-cron.sh
ok "Backup cron installed"

# ─── Phase 14: Node Exporter Textfile ───────────────────────────────
log "Phase 14: Health Metrics"
mkdir -p /var/lib/node_exporter/textfile
cp /var/www/abinawa-store/infra/scripts/maintenance/health-validator.sh /etc/cron.d/abinawa-health
chmod +x /etc/cron.d/abinawa-health

# Add to root crontab
(crontab -l 2>/dev/null; echo "* * * * * /etc/cron.d/abinawa-health") | crontab -
ok "Health metrics cron installed"

# ─── Phase 15: Hardening Verification ──────────────────────────────
log "Phase 15: Security Hardening Check"
bash /var/www/abinawa-store/infra/scripts/hardening-check.sh || true

# ─── Summary ─────────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ABINAWA — Enterprise Ultra Setup Complete                  ║"
echo "╠══════════════════════════════════════════════════════════════╣"
echo "║  App:          https://$WWW_DOMAIN"
echo "║  API:          https://$WWW_DOMAIN/api/health"
echo "║  Metrics:      http://$SERVER_IP:9090 (Prometheus)"
echo "║  Dashboards:   http://$SERVER_IP:3001 (Grafana)"
echo "║  Logs:         http://$SERVER_IP:3100 (Loki)"
echo "║  Traces:       http://$SERVER_IP:3200 (Tempo)"
echo "║  Cache:        http://$SERVER_IP:8081 (Redis Commander)"
echo "║"
echo "║  Redis Password: $REDIS_PASSWORD"
echo "║  Grafana Admin:  admin / $GRAFANA_PASSWORD"
echo "║"
echo "║  Next steps:"
echo "║  1. Point DNS $DOMAIN → $SERVER_IP (Cloudflare proxied)"
echo "║  2. Set env vars in .env.production"
echo "║  3. Run: bash infra/scripts/health-check.sh"
echo "║  4. Run: bash infra/scripts/hardening-check.sh"
echo "║"
echo "║  Backups:     /backup/abinawa (daily 02:00)"
echo "║  Logs:        /var/log/abinawa"
echo "║  Config:      /etc/nginx"
echo "╚══════════════════════════════════════════════════════════════╝"
