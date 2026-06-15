# ABINAWA — Free Local Testing (No Server Required)

Your dev server is running at **`http://localhost:3000`**. Here are three free ways to test it from other devices.

---

## Option 1: LAN Access (Simplest)

Access from your phone, tablet, or another laptop on the **same WiFi**.

**1.** Find your local IP:

```powershell
# Run this in PowerShell:
(Get-NetIPAddress -AddressFamily IPv4 | Where-Object PrefixOrigin -Eq 'Dhcp').IPAddress
```

Yours is: **`http://192.168.1.18:3000`**

**2.** On any device connected to the same WiFi, open:

```
http://192.168.1.18:3000
```

Your phone will see the ABINAWA store.

> **Firewall already configured** — port 3000 is open on your local network.

---

## Option 2: Local Domain via Hosts File

Simulate the real domain **`www.abinawa-store.com`** pointing to your local machine.

**1.** Open **Notepad as Administrator**

**2.** Open file: **`C:\Windows\System32\drivers\etc\hosts`**

**3.** Add this line at the bottom:

```
127.0.0.1  www.abinawa-store.com abinawa-store.com
```

**4.** Save and close

**5.** Open your browser: **`http://www.abinawa-store.com:3000`**

---

## Option 3: ngrok — Public HTTPS URL (Best for Testing)

Get a free public URL with **real HTTPS** — works from anywhere, not just your WiFi. Perfect for testing Stripe webhooks, mobile browsers, or sharing with a client.

**1.** Download ngrok (free, no login required):
```
https://ngrok.com/download
```

**2.** Unzip `ngrok.exe` anywhere (e.g., `C:\ngrok\`)

**3.** Run this in PowerShell:
```powershell
C:\ngrok\ngrok.exe http http://localhost:3000
```

**4.** You'll see a public HTTPS URL like:
```
https://a1b2c3d4e5f6.ngrok-free.app
```

**5.** Open that URL from any device, anywhere in the world.

> **Note:** ngrok free tier shows a warning banner. Paid ngrok removes it.

---

## Test Checklist

Once you can access the site from another device, verify these work:

| Test | URL |
|------|-----|
| Homepage | `http://192.168.1.18:3000/` |
| Shop page | `http://192.168.1.18:3000/shop` |
| Product page | `http://192.168.1.18:3000/shop/aura-sweater` |
| Cart | `http://192.168.1.18:3000/cart` |
| Checkout | `http://192.168.1.18:3000/checkout` |
| API health | `http://192.168.1.18:3000/api/health` |
| Robots.txt | `http://192.168.1.18:3000/robots.txt` |
| Sitemap | `http://192.168.1.18:3000/sitemap.xml` |

---

## Comparison

| Feature | LAN (Option 1) | Hosts File (Option 2) | ngrok (Option 3) |
|---------|:---:|:---:|:---:|
| Free | ✅ | ✅ | ✅ |
| Other devices on WiFi | ✅ | ❌ | ✅ |
| From outside your home | ❌ | ❌ | ✅ |
| HTTPS | ❌ | ❌ | ✅ |
| Real domain name | ❌ | ✅ (fake) | ❌ (ngrok URL) |
| Stripe webhooks | ❌ | ❌ | ✅ |
| Setup time | 0 sec | 30 sec | 2 min |

**Recommendation:** Start with **Option 1 (LAN)** for basic testing, then use **Option 3 (ngrok)** when you need HTTPS (Stripe, mobile, sharing).
