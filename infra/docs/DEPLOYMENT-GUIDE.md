# ABINAWA — Deployment Guide
## Make https://www.abinawa-store.com accessible from any browser

---

## Prerequisites

| Item | Where to get it |
|------|----------------|
| Domain `abinawa-store.com` | Buy from Namecheap, GoDaddy, Porkbun (~$10/year) |
| Cloudflare account | Free at https://dash.cloudflare.com/sign-up |
| VPS server | DigitalOcean, Linode, Vultr, Hetzner (~$12-24/month) |
| Server IP | Get from your VPS provider dashboard |

---

## Step 1: Buy & Configure Cloudflare

**1.1** Create a free Cloudflare account: https://dash.cloudflare.com/sign-up

**1.2** Click **Add a Site**, enter `abinawa-store.com`

**1.3** Select **Free** plan

**1.4** Cloudflare will scan existing DNS — skip, there are none

**1.5** Cloudflare shows two nameservers like:
```
dara.ns.cloudflare.com
declan.ns.cloudflare.com
```
**Save these — you'll need them in Step 2.**

---

## Step 2: Point Domain to Cloudflare

Go to your **domain registrar** (where you bought `abinawa-store.com`):

**2.1** Find **Nameservers** or **DNS Management**

**2.2** Replace existing nameservers with the two Cloudflare nameservers from Step 1.5

**2.3** Wait 5–30 minutes for propagation

**Verify:**
```bash
# If on Mac/Linux:
whois abinawa-store.com | grep "Name Server"

# If on Windows:
nslookup -type=NS abinawa-store.com
```
Should show `dara.ns.cloudflare.com` and `declan.ns.cloudflare.com`

---

## Step 3: Provision a VPS Server

**3.1** Create an account at your preferred provider:

| Provider | Cheapest Plan | Recommended |
|----------|--------------|-------------|
| DigitalOcean | $6/mo | $24/mo (2 CPU, 2GB RAM) |
| Linode | $12/mo | $24/mo (2 CPU, 4GB RAM) |
| Vultr | $6/mo | $24/mo (2 CPU, 4GB RAM) |
| Hetzner | $4/mo | $10/mo (2 CPU, 4GB RAM) |

**3.2** Create a new **Ubuntu 24.04 LTS** server

**3.3** When creating, add your SSH public key for passwordless login

**3.4** Note the **server IP address** (e.g., `159.89.100.200`)

**Verify:**
```bash
ping YOUR_SERVER_IP
# Should get replies
```

---

## Step 4: Add DNS Records in Cloudflare

**4.1** Go back to Cloudflare Dashboard → your site → **DNS** → **Records**

**4.2** Add these records (click **Add Record** for each):

| Type | Name | IPv4 Address | Proxy Status | TTL |
|------|------|-------------|--------------|-----|
| A | `@` | `YOUR_SERVER_IP` | Proxied (orange cloud) | Auto |
| A | `www` | `YOUR_SERVER_IP` | Proxied (orange cloud) | Auto |

> Replace `YOUR_SERVER_IP` with your actual server IP from Step 3.4
>
> **Proxied (orange cloud)** = Cloudflare protects your server, caches content, and speeds up delivery

**4.3** Go to **SSL/TLS** → **Overview** → Set to **Full (Strict)**

**4.4** Go to **SSL/TLS** → **Edge Certificates**:
- Always Use HTTPS: **On**
- Automatic HTTPS Rewrites: **On**
- HSTS: **On** → Max Age: 12 months → Include Subdomains: **On** → Preload: **On**

**4.5** Go to **Speed** → **Optimization**:
- Auto Minify: JavaScript **On**, CSS **On**, HTML **On**
- Brotli: **On**
- HTTP/3: **On**

**4.6** Go to **Network**:
- WebSockets: **On**
- HTTP/2: **On**
- HTTP/3: **On**
- 0-RTT: **On**

**Verify DNS propagation (wait 5 min):**
```bash
# On your local machine:
nslookup www.abinawa-store.com
# Should return YOUR_SERVER_IP (or Cloudflare IP if proxied)

# Or use online tool: https://dnschecker.org
```

---

## Step 5: Connect to Your Server

```bash
# On your local machine (Mac/Linux):
ssh root@YOUR_SERVER_IP

# On Windows (PowerShell):
ssh root@YOUR_SERVER_IP

# If using a password instead of SSH key:
ssh root@YOUR_SERVER_IP
# Enter the password sent by your VPS provider
```

---

## Step 6: Upload the Project Code

**Option A: Git (recommended)**

```bash
# On your server:
cd /var/www
git clone https://github.com/anomalyco/ecom.git abinawa-store
cd abinawa-store
```

**Option B: SCP from your local machine**
```bash
# On your local machine (replace USER with your SSH username):
cd C:\Users\abina\Downloads\Folder Baru\ECOM
scp -r . root@YOUR_SERVER_IP:/var/www/abinawa-store
```

**Option C: rsync (Linux/Mac — faster for large projects)**
```bash
rsync -avz --exclude node_modules --exclude .next --exclude .git \
  . root@YOUR_SERVER_IP:/var/www/abinawa-store
```

---

## Step 7: Configure Environment Variables

**7.1** Edit the production env file on the server:
```bash
nano /var/www/abinawa-store/.env.production
```

**7.2** Update these values with real credentials:

```env
# Database — create a free PostgreSQL at https://neon.tech or https://supabase.com
DATABASE_URL=postgresql://user:pass@your-db-host:5432/abinawa?sslmode=require

# Redis — get free at https://upstash.com or https://redis.com
REDIS_URL=redis://user:pass@your-redis-host:6379

# Stripe — get keys from https://dashboard.stripe.com/apikeys
STRIPE_SECRET_KEY=sk_live_your_actual_key
STRIPE_PUBLISHABLE_KEY=pk_live_your_actual_key
STRIPE_WEBHOOK_SECRET=whsec_your_actual_key

# Storage — use https://aws.amazon.com/s3 or https://backblaze.com
S3_ACCESS_KEY_ID=your_actual_key
S3_SECRET_ACCESS_KEY=your_actual_secret
S3_BUCKET=abinawa-production

# Email — use https://resend.com or https://sendgrid.com
SMTP_HOST=your-smtp-host
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password

# Generate these with: openssl rand -hex 32
JWT_SECRET=replace_with_actual_random_64_chars
SESSION_SECRET=replace_with_actual_random_64_chars
NEXTAUTH_SECRET=replace_with_actual_random_64_chars
```

> **Need free services?**
> - Database: https://neon.tech (free 1GB PostgreSQL)
> - Redis: https://upstash.com (free 100MB Redis)
> - Email: https://resend.com (free 100 emails/day)
> - Storage: https://backblaze.com (free 10GB S3-compatible)

**7.3** Secure the env file:
```bash
chmod 600 /var/www/abinawa-store/.env.production
```

---

## Step 8: One-Command Server Setup

**8.1** Make the setup script executable:
```bash
chmod +x /var/www/abinawa-store/infra/scripts/setup-all.sh
```

**8.2** Run it:
```bash
cd /var/www/abinawa-store
bash infra/scripts/setup-all.sh
```

This will take 5–10 minutes. It installs:
- Node.js 24 + pnpm
- Docker + Docker Compose
- Nginx + Brotli + HTTP/3
- Let's Encrypt SSL
- UFW firewall (ports 22, 80, 443 only)
- Fail2ban (SSH + HTTP protection)
- Logrotate
- Redis cache
- Prometheus + Loki + Tempo + Grafana
- Daily backup cron

---

## Step 9: Verify It's Working

```bash
# From your server:
curl -s https://www.abinawa-store.com/ | head -5
# Should show HTML starting with <!DOCTYPE html>

curl -s https://www.abinawa-store.com/api/health
# Should return HTTP 200

curl -s https://www.abinawa-store.com/robots.txt
# Should show sitemap pointing to your domain
```

**Run the full health check:**
```bash
cd /var/www/abinawa-store
bash infra/scripts/health-check.sh www.abinawa-store.com
```

---

## Step 10: Access from Your Browser

Open any browser and go to:

```
https://www.abinawa-store.com
```

It should show the ABINAWA store homepage with HTTPS.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| **"This site can't be reached"** | DNS hasn't propagated. Wait 5–30 min. Check: `nslookup www.abinawa-store.com` |
| **"SSL certificate error"** | Cloudflare provisions SSL within 24h. Go to SSL/TLS → Edge Certificates. If still pending, set SSL mode to "Flexible" temporarily |
| **"502 Bad Gateway"** | Nginx can't reach the app. Run: `systemctl status abinawa-store` and `docker ps` |
| **"Connection refused"** | Server firewall blocking. Run: `ufw status` — should show 22, 80, 443 as ALLOW |
| **Blank white page** | App started but has an error. Run: `docker logs abinawa-app --tail 50` |
| **Mixed content (HTTP images)** | Set `NEXT_PUBLIC_SITE_URL=https://www.abinawa-store.com` in env file |
| **API returns 503** | Database not connected. Check: `pg_isready` |

---

## Quick Commands Reference

```bash
# Check application status
systemctl status abinawa-store
docker ps --filter name=abinawa

# View logs
docker logs abinawa-app --tail 50
journalctl -u abinawa-store -n 50

# Restart application
systemctl restart abinawa-store
# OR
docker restart abinawa-app

# Reload nginx
nginx -t && systemctl reload nginx

# SSL renewal test
certbot renew --dry-run

# Run backup
bash /var/www/abinawa-store/infra/backup/backup.sh

# Check firewall
ufw status numbered

# Run health check
bash /var/www/abinawa-store/infra/scripts/health-check.sh

# Update code and redeploy
cd /var/www/abinawa-store && git pull
systemctl restart abinawa-store
```

---

## Cost Breakdown

| Service | Free Option | Paid Option |
|---------|-----------|-------------|
| Domain | — | $10/year |
| Cloudflare | ✅ Free | $20/mo (Pro) |
| VPS | — | $12-24/mo |
| Database | Neon (free) | $19/mo |
| Redis | Upstash (free) | $15/mo |
| Email | Resend (free) | $20/mo |
| Storage | Backblaze (free 10GB) | Pay per use |
| SSL | ✅ Free (Let's Encrypt) | — |
| Monitoring | ✅ Included (Prometheus/Grafana) | — |
| **Total** | **$12-24/mo** | **$50-100/mo** |
