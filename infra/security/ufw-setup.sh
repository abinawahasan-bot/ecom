#!/bin/bash
# =============================================================================
# ABINAWA — UFW Firewall Setup
# =============================================================================

set -euo pipefail

echo "=== ABINAWA UFW Firewall Setup ==="

# Reset to defaults
ufw --force reset
ufw default deny incoming
ufw default allow outgoing

# SSH
ufw allow 22/tcp comment "SSH"
ufw limit 22/tcp comment "SSH rate-limited"

# HTTP / HTTPS
ufw allow 80/tcp comment "HTTP"
ufw allow 443/tcp comment "HTTPS"

# Monitoring (internal only)
ufw allow from 10.0.0.0/8 to any port 9090 proto tcp comment "Prometheus (internal)"
ufw allow from 10.0.0.0/8 to any port 3000 proto tcp comment "Grafana (internal)"
ufw allow from 172.16.0.0/12 to any port 9090 proto tcp comment "Prometheus (docker)"
ufw allow from 172.16.0.0/12 to any port 3000 proto tcp comment "Grafana (docker)"

# Deny everything else
ufw deny in on eth0 to any port 5432 comment "PostgreSQL (blocked)"
ufw deny in on eth0 to any port 6379 comment "Redis (blocked)"
ufw deny in on eth0 to any port 7700 comment "Meilisearch (blocked)"

# Enable logging
ufw logging on

# Enable firewall
ufw --force enable

echo ""
echo "=== UFW Status ==="
ufw status verbose
