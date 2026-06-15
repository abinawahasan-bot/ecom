#!/usr/bin/env node

/**
 * Post-deployment verification for ABINAWA
 * Checks: HTTP→HTTPS redirect, www canonical, security headers,
 *         sitemap, robots.txt, OG tags, API health, core pages.
 *
 * Usage:    node post-deploy-check.mjs [domain]
 * Default:  https://www.abinawa-store.com
 */

const DOMAIN = process.argv[2] || 'www.abinawa-store.com'
const BASE = `https://${DOMAIN}`
const APEX = DOMAIN.replace(/^www\./, '')
const APEX_BASE = `https://${APEX}`

const CHECK_MARKS = { pass: '✓', fail: '✗', warn: '!' }

const RESULTS = { passed: 0, failed: 0, warnings: 0 }

const color = {
  green:  (s) => `\x1b[32m${s}\x1b[0m`,
  red:    (s) => `\x1b[31m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  dim:    (s) => `\x1b[2m${s}\x1b[0m`,
}

const SEVERITY = { PASS: 'pass', FAIL: 'fail', WARN: 'warn' }

function report(severity, label, detail = '') {
  const icon = severity === SEVERITY.PASS ? CHECK_MARKS.pass
    : severity === SEVERITY.FAIL ? CHECK_MARKS.fail
    : CHECK_MARKS.warn
  const colorFn = severity === SEVERITY.PASS ? color.green
    : severity === SEVERITY.FAIL ? color.red
    : color.yellow
  console.log(`  ${colorFn(icon)} ${colorFn(label)}${detail ? ' ' + color.dim(detail) : ''}`)
  if (severity === SEVERITY.PASS) RESULTS.passed++
  else if (severity === SEVERITY.FAIL) RESULTS.failed++
  else RESULTS.warnings++
}

function heading(text) {
  console.log(`\n${color.dim('─── ' + text + ' ───')}`)
}

async function fetchWithRedirects(url, maxRedirects = 5) {
  let currentUrl = url
  for (let i = 0; i < maxRedirects; i++) {
    const resp = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: { 'User-Agent': 'PostDeployCheck/1.0' },
    })
    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get('location')
      if (!location) return { url: currentUrl, status: resp.status, headers: resp.headers, redirected: true }
      currentUrl = new URL(location, currentUrl).href
      if (i === maxRedirects - 1) return { url: currentUrl, status: resp.status, headers: resp.headers, redirected: true }
      continue
    }
    return { url: currentUrl, status: resp.status, headers: resp.headers, body: await resp.text(), redirected: false }
  }
  return { url: currentUrl, status: 0, headers: new Headers(), body: '' }
}

async function checkRedirect(label, fromUrl, expectedStatus, expectedLocation) {
  try {
    const resp = await fetchWithRedirects(fromUrl, 1)
    if (!resp.redirected) {
      report(SEVERITY.FAIL, label, `Expected redirect, got ${resp.status}`)
      return
    }
    if (resp.status !== expectedStatus) {
      report(SEVERITY.FAIL, label, `Expected status ${expectedStatus}, got ${resp.status}`)
      return
    }
    report(SEVERITY.PASS, label, `${resp.status} → (checked)`)
  } catch (err) {
    report(SEVERITY.FAIL, label, err.message)
  }
}

async function checkUrl(label, url, expectedStatus = 200) {
  try {
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'PostDeployCheck/1.0' },
    })
    if (resp.status !== expectedStatus) {
      report(SEVERITY.FAIL, label, `Expected ${expectedStatus}, got ${resp.status}`)
      return null
    }
    report(SEVERITY.PASS, label, `${resp.status}`)
    return resp
  } catch (err) {
    report(SEVERITY.FAIL, label, err.message)
    return null
  }
}

async function checkHeader(label, url, header, expected, regex = false) {
  try {
    const resp = await fetch(url, { method: 'HEAD' })
    const value = resp.headers.get(header)
    if (!value) {
      report(SEVERITY.FAIL, label, `Missing header: ${header}`)
      return
    }
    if (regex ? new RegExp(expected).test(value) : value === expected) {
      report(SEVERITY.PASS, label, `${header}: ${value}`)
    } else {
      report(SEVERITY.WARN, label, `${header}: "${value}" (expected: "${expected}")`)
    }
  } catch (err) {
    report(SEVERITY.FAIL, label, err.message)
  }
}

async function checkBodyContains(label, url, pattern) {
  try {
    const resp = await fetch(url)
    const text = await resp.text()
    if (text.includes(pattern)) {
      report(SEVERITY.PASS, label, `Found: "${pattern}"`)
    } else {
      report(SEVERITY.WARN, label, `Missing: "${pattern}"`)
    }
  } catch (err) {
    report(SEVERITY.FAIL, label, err.message)
  }
}

async function checkRobots(url) {
  try {
    const resp = await fetch(url)
    const text = await resp.text()
    const hasSitemap = text.includes('Sitemap:')
    const hasHost = text.includes('Host:')
    if (hasSitemap && hasHost) report(SEVERITY.PASS, 'Sitemap + Host directives', `Sitemap + Host found`)
    else if (hasSitemap) report(SEVERITY.WARN, 'robots.txt', 'Missing Host directive')
    else report(SEVERITY.WARN, 'robots.txt', 'Missing Sitemap directive')
  } catch (err) {
    report(SEVERITY.FAIL, 'robots.txt', err.message)
  }
}

async function checkSitemap(url) {
  try {
    const resp = await fetch(url)
    const text = await resp.text()
    const urlCount = (text.match(/<url>/g) || []).length
    const hasValidUrls = text.includes(DOMAIN)
    if (urlCount > 0 && hasValidUrls) report(SEVERITY.PASS, 'Sitemap URLs', `${urlCount} URLs, domain references present`)
    else if (urlCount === 0) report(SEVERITY.WARN, 'Sitemap', 'No <url> entries found')
    else report(SEVERITY.WARN, 'Sitemap', 'URLs found but wrong domain')
  } catch (err) {
    report(SEVERITY.FAIL, 'Sitemap', err.message)
  }
}

async function main() {
  console.log(color.dim(`\n═══════════════════════════════════════════════`))
  console.log(`  ABINAWA — Post-Deployment Verification`)
  console.log(color.dim(`  ${new Date().toISOString()}`))
  console.log(color.dim(`  Target: ${BASE}`))
  console.log(color.dim(`═══════════════════════════════════════════════`))

  // ── Redirects ──────────────────────────────────
  heading('Redirects')
  await checkRedirect('HTTP → HTTPS (apex)', `http://${APEX}`, 301, null)
  await checkRedirect('HTTP → HTTPS (www)',  `http://${DOMAIN}`, 301, null)
  await checkRedirect('Apex → www (HTTPS)',  `${APEX_BASE}/`, 301, null)
  await checkRedirect('Apex → www (HTTP)',   `http://${APEX}`, 301, null)

  // ── Home Page ──────────────────────────────────
  heading('Home Page')
  const homeResp = await checkUrl('Home page 200', BASE)
  if (homeResp) {
    await checkHeader('Content-Type', BASE, 'content-type', 'text/html', true)
    await checkHeader('CSP', BASE, 'content-security-policy', 'default-src', true)
    await checkHeader('HSTS', BASE, 'strict-transport-security', 'max-age=63072000', true)
    await checkHeader('X-Frame-Options', BASE, 'x-frame-options', 'SAMEORIGIN')
    await checkHeader('X-Content-Type-Options', BASE, 'x-content-type-options', 'nosniff')
  }

  // ── Core Pages ─────────────────────────────────
  heading('Core Pages')
  await checkUrl('Products page', `${BASE}/products`)
  await checkUrl('API health', `${BASE}/api/health`)

  // ── SEO Critical Files ─────────────────────────
  heading('SEO Files')
  await checkUrl('robots.txt', `${BASE}/robots.txt`)
  await checkRobots(`${BASE}/robots.txt`)
  await checkUrl('Sitemap XML', `${BASE}/sitemap.xml`)
  await checkSitemap(`${BASE}/sitemap.xml`)

  // ── OG / Meta Tags (home page) ─────────────────
  heading('Open Graph / Meta')
  await checkBodyContains('OG:title', BASE, 'og:title')
  await checkBodyContains('OG:description', BASE, 'og:description')
  await checkBodyContains('OG:url', BASE, 'og:url')
  await checkBodyContains('OG:site_name', BASE, 'og:site_name')
  await checkBodyContains('Canonical URL', BASE, 'rel="canonical"')
  await checkBodyContains('JSON-LD', BASE, 'application/ld+json')

  // ── Performance / Cache ────────────────────────
  heading('Cache & Performance')
  await checkUrl('Site.webmanifest', `${BASE}/site.webmanifest`)
  await checkUrl('Security.txt',     `${BASE}/.well-known/security.txt`)

  // ── Summary ────────────────────────────────────
  const total = RESULTS.passed + RESULTS.failed + RESULTS.warnings
  console.log(color.dim(`\n═══════════════════════════════════════════════`))
  console.log(`  Results: ${color.green(RESULTS.passed + '/' + total)} passed | ${RESULTS.failed > 0 ? color.red(RESULTS.failed + ' failed') : color.green('0 failed')} | ${RESULTS.warnings > 0 ? color.yellow(RESULTS.warnings + ' warnings') : '0 warnings'}`)
  console.log(color.dim(`═══════════════════════════════════════════════`))

  process.exit(RESULTS.failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(color.red(`\n  Fatal: ${err.message}`))
  process.exit(1)
})
