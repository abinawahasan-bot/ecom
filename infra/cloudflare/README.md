# ABINAWA — Cloudflare DNS & CDN Setup

## Prerequisites

- Domain `abinawa-store.com` registered at your registrar
- Cloudflare account
- Server IP address (where the app runs)

## Step 1: Add Domain to Cloudflare

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Click **Add a Site**
3. Enter `abinawa-store.com`
4. Select the **Pro** plan (recommended for production) or **Free** plan
5. Cloudflare will scan existing DNS records (none expected)

## Step 2: DNS Records

Add these DNS records in the Cloudflare dashboard:

| Type | Name | Value | Proxy | TTL |
|------|------|-------|-------|-----|
| A | `@` | `SERVER_IP` | Proxied (orange cloud) | Auto |
| A | `www` | `SERVER_IP` | Proxied (orange cloud) | Auto |
| CAA | `@` | `0 issue "letsencrypt.org"` | Proxied | Auto |
| TXT | `@` | `v=spf1 -all` | Proxied | Auto |

> **Replace `SERVER_IP`** with your actual server IP address.
>
> **Proxy mode** (orange cloud) enables Cloudflare CDN, DDoS protection, SSL, HTTP/3, and caching.

## Step 3: SSL/TLS Settings

Navigate to **SSL/TLS** → **Overview**:

- **SSL/TLS Encryption Mode**: **Full (Strict)**
- **Minimum TLS Version**: **1.2**
- **Automatic HTTPS Rewrites**: **On**

### Edge Certificates

Navigate to **SSL/TLS** → **Edge Certificates**:

| Setting | Value |
|---------|-------|
| Always Use HTTPS | **On** |
| HTTP Strict Transport Security (HSTS) | **On** |
| HSTS Max Age | **12 months** (recommended) |
| Include Subdomains | **On** |
| Preload | **On** |
| Minimum TLS Version | **TLS 1.2** |
| Opportunistic Encryption | **On** |
| TLS 1.3 | **On** |
| Automatic HTTPS Rewrites | **On** |
| Certificate Transparency Monitoring | **On** |
| Universal SSL | **On** (auto-provisioned) |

## Step 4: Speed Settings

Navigate to **Speed** → **Optimization**:

| Setting | Value |
|---------|-------|
| Auto Minify | **JavaScript: On, CSS: On, HTML: On** |
| Brotli | **On** |
| HTTP/3 (with QUIC) | **On** |
| 0-RTT Connection Resumption | **On** |
| Rocket Loader | **Off** (can break Next.js) |
| Mirage | **Off** |
| Polish | **Lossless** (if using Cloudflare images) |

### Cache Rules

Navigate to **Caching** → **Configuration**:

- **Browser Cache TTL**: **4 hours** (or longer for static sites)
- **Always Online**: **On**

Add a Page Rule (or Cache Rule):

```
*abinawa-store.com/_next/static/*
  → Cache Level: Cache Everything
  → Edge Cache TTL: 30 days
  → Browser Cache TTL: 30 days

*abinawa-store.com/static/*
  → Cache Level: Cache Everything
  → Edge Cache TTL: 30 days
  → Browser Cache TTL: 30 days

*abinawa-store.com/api/*
  → Cache Level: Standard
  → Edge Cache TTL: 0 (bypass for API)
```

## Step 5: Security Settings

Navigate to **Security** → **Settings**:

| Setting | Value |
|---------|-------|
| Security Level | **High** |
| Challenge Passage | **30 minutes** |
| Browser Integrity Check | **On** |
| IP Geolocation | **On** (useful for localization) |

### WAF (Web Application Firewall)

Navigate to **Security** → **WAF**:

- Enable all OWASP Core Rulesets
- Enable Cloudflare Managed Rulesets
- Custom rule: Block requests with no User-Agent:

  ```
  (not http.request.user_agent exists)
  → Block
  ```

- Custom rule: Rate limiting for login:

  ```
  (http.request.uri.path contains "/auth/login")
  → Rate Limit: 10 requests per minute
  → Block for 10 minutes
  ```

### DDoS Protection

Cloudflare automatically provides DDoS protection at Layer 3/4/7. Ensure:

- **DDoS**: **On** (default, cannot disable)
- **Advanced DDoS**: **On** (Pro+)

## Step 6: Network Settings

Navigate to **Network**:

| Setting | Value |
|---------|-------|
| HTTP/2 | **On** |
| HTTP/3 (with QUIC) | **On** |
| gRPC | **On** |
| WebSockets | **On** (required!) |
| 0-RTT Connection Resumption | **On** |
| IPv6 Compatibility | **On** |
| Onion Routing | **On** |
| Pseudo IPv4 | **Off** |
| IP Geolocation | **On** |

## Step 7: Update Nameservers

1. After adding the domain, Cloudflare will show two nameservers (e.g., `dara.ns.cloudflare.com` and `declan.ns.cloudflare.com`)
2. Go to your domain **registrar** (where you bought `abinawa-store.com`)
3. Replace the existing nameservers with Cloudflare's
4. Propagation takes 5–30 minutes (up to 48 hours in rare cases)

## Step 8: Verify

```bash
# Check nameservers
whois abinawa-store.com | grep -i "name server"

# Check DNS propagation
dig +short abinawa-store.com
dig +short www.abinawa-store.com

# Check SSL
echo | openssl s_client -connect www.abinawa-store.com:443 -servername www.abinawa-store.com 2>/dev/null | openssl x509 -noout -dates

# Full health check
bash infra/scripts/health-check.sh
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| SSL Error (ERR_SSL_VERSION_OR_CIPHER_MISMATCH) | Set SSL mode to Full (Strict), enable TLS 1.2+ |
| Redirect loop | Ensure Nginx only redirects non-www to www, not HTTP to HTTPS (Cloudflare handles that) |
| WebSocket errors | Enable WebSockets in Cloudflare Network tab |
| 502 Bad Gateway | Ensure Nginx is running and proxying to port 3000 |
| 525 SSL Handshake Failed | Check origin server certificate; use Full (Strict) mode |
| DNS_PROBE_FINISHED_NXDOMAIN | Wait for DNS propagation (up to 48h) |
