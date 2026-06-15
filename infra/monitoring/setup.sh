#!/bin/bash
# =============================================================================
# ABINAWA — Monitoring Stack Setup (Prometheus + Node Exporter + Grafana)
# =============================================================================

set -euo pipefail

echo "=== ABINAWA Monitoring Stack Setup ==="

# 1. Create monitoring directories
mkdir -p /var/www/abinawa-store/infra/monitoring
mkdir -p /var/www/abinawa-store/infra/monitoring/prometheus/alerts
mkdir -p /var/www/abinawa-store/infra/monitoring/grafana/provisioning/datasources
mkdir -p /var/www/abinawa-store/infra/monitoring/grafana/provisioning/dashboards
mkdir -p /var/www/abinawa-store/infra/monitoring/grafana/dashboards

# 2. Set Grafana admin password
if [ -z "${GRAFANA_ADMIN_PASSWORD:-}" ]; then
    GRAFANA_ADMIN_PASSWORD=$(openssl rand -base64 24)
    echo "Grafana admin password: $GRAFANA_ADMIN_PASSWORD"
    echo "Save this password!"
fi
export GRAFANA_ADMIN_PASSWORD

# 3. Create Docker network
docker network create abinawa-monitoring 2>/dev/null || true

# 4. Start monitoring stack
echo "Starting monitoring stack..."
docker compose -f /var/www/abinawa-store/infra/monitoring/docker-compose.monitoring.yml up -d

# 5. Wait for services
echo "Waiting for services..."
for i in {1..30}; do
    if curl -sf http://localhost:9090/-/healthy >/dev/null 2>&1; then
        echo "Prometheus ready"
        break
    fi
    sleep 2
done

for i in {1..30}; do
    if curl -sf http://localhost:9100/metrics >/dev/null 2>&1; then
        echo "Node Exporter ready"
        break
    fi
    sleep 2
done

for i in {1..30}; do
    if curl -sf http://localhost:3001/api/health >/dev/null 2>&1; then
        echo "Grafana ready"
        break
    fi
    sleep 2
done

# 6. Import dashboards
echo "Setting up dashboards..."

# Node Exporter Full dashboard (ID: 1860)
cat > /var/www/abinawa-store/infra/monitoring/grafana/dashboards/node-exporter-full.json << 'DASHBOARD'
{
  "dashboard": {
    "id": null,
    "title": "ABINAWA — System Overview",
    "tags": ["abinawa", "production"],
    "timezone": "browser",
    "schemaVersion": 16,
    "version": 0,
    "panels": []
  },
  "overwrite": true
}
DASHBOARD

echo ""
echo "=== Monitoring Stack Ready ==="
echo "Prometheus:  http://localhost:9090"
echo "Node Exporter: http://localhost:9100"
echo "Grafana:     http://localhost:3001 (admin / $GRAFANA_ADMIN_PASSWORD)"
echo ""
echo "To add Grafana dashboards:"
echo "  1. Login to Grafana at http://localhost:3001"
echo "  2. Add Prometheus datasource (URL: http://prometheus:9090)"
echo "  3. Import dashboard IDs: 1860 (Node Exporter), 9614 (Nginx), 11333 (Docker)"
