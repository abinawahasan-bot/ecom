#!/bin/bash
# =============================================================================
# ABINAWA — Let's Encrypt SSL Setup
# https://www.abinawa-store.com
# =============================================================================

set -euo pipefail

DOMAIN="abinawa-store.com"
WWW_DOMAIN="www.abinawa-store.com"
EMAIL="admin@abinawa-store.com"

echo "=== ABINAWA SSL Setup ==="

# 1. Install Certbot
echo ">>> Installing Certbot..."
apt-get update -qq
apt-get install -y -qq certbot python3-certbot-nginx

# 2. Generate DH parameters (2048-bit for speed, or 4096 for paranoia)
echo ">>> Generating Diffie-Hellman parameters..."
mkdir -p /etc/nginx/ssl
if [ ! -f /etc/nginx/ssl/dhparam.pem ]; then
    openssl dhparam -out /etc/nginx/ssl/dhparam.pem 4096
fi

# 3. Create ACME challenge directory
mkdir -p /var/www/acme

# 4. Obtain certificate
echo ">>> Obtaining Let's Encrypt certificate for $DOMAIN and $WWW_DOMAIN..."
certbot certonly --webroot \
    -w /var/www/acme \
    -d "$DOMAIN" \
    -d "$WWW_DOMAIN" \
    --email "$EMAIL" \
    --agree-tos \
    --non-interactive \
    --force-renewal \
    --preferred-challenges http

# 5. Set up auto-renewal cron job
echo ">>> Setting up auto-renewal cron job..."
cat > /etc/cron.d/certbot-renew << 'CRON'
# Certbot renewal — runs twice daily, checks expiry
SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

0 3,15 * * * root certbot renew --quiet --deploy-hook "systemctl reload nginx"
CRON

chmod 644 /etc/cron.d/certbot-renew

# 6. Test renewal
echo ">>> Testing renewal dry-run..."
certbot renew --dry-run

echo ""
echo "=== SSL Setup Complete ==="
echo "Certificates: /etc/letsencrypt/live/$WWW_DOMAIN/"
echo "Auto-renewal: /etc/cron.d/certbot-renew"
echo "DH Params:    /etc/nginx/ssl/dhparam.pem"
echo ""
echo "Next step: Enable the site with:"
echo "  ln -sf /etc/nginx/sites-available/abinawa-store /etc/nginx/sites-enabled/"
echo "  nginx -t && systemctl reload nginx"
