# Security Headers

## Overview

This document describes the security headers configured for the News Aggregator application and how to verify they're working correctly.

## Headers Configured

### 1. Content Security Policy (CSP)
**Purpose:** Prevent XSS attacks by restricting resource sources

**Configuration:**
- `default-src 'self'` - Only load resources from same origin by default
- `script-src 'self' 'unsafe-inline' 'unsafe-eval'` - Allow scripts from self + inline (Next.js requirement)
- `style-src 'self' 'unsafe-inline'` - Allow styles from self + inline (Tailwind CSS + Next.js)
- `img-src 'self' https: data:` - Allow images from HTTPS + data URIs
- `connect-src 'self' https://us.i.posthog.com https://*.sentry.io` - Allow API calls to PostHog + Sentry
- `frame-src 'none'` - Block all iframes
- `frame-ancestors 'none'` - Prevent clickjacking (don't allow embedding)

**Notes:**
- Currently using `'unsafe-inline'` and `'unsafe-eval'` for scripts due to Next.js hydration requirements
- TODO: Migrate to nonce-based CSP for improved security in future iterations

### 2. X-Frame-Options
**Purpose:** Prevent clickjacking attacks

**Configuration:** `DENY` - Don't allow this site to be embedded in any iframe

### 3. X-Content-Type-Options
**Purpose:** Prevent MIME type sniffing

**Configuration:** `nosniff` - Browsers must respect declared Content-Type

### 4. Referrer-Policy
**Purpose:** Control referrer information sent with requests

**Configuration:** `strict-origin-when-cross-origin`
- Same-origin: Send full URL
- Cross-origin HTTPS→HTTPS: Send origin only
- Cross-origin HTTPS→HTTP: Send nothing

### 5. Permissions-Policy
**Purpose:** Disable unnecessary browser features

**Configuration:**
- `camera=()` - Disable camera access
- `microphone=()` - Disable microphone access
- `geolocation=()` - Disable geolocation
- `interest-cohort=()` - Disable FLoC (privacy)

### 6. Strict-Transport-Security (HSTS)
**Purpose:** Force HTTPS connections

**Configuration:** `max-age=31536000; includeSubDomains; preload`
- Applied in **production only** (requires HTTPS)
- 1 year duration
- Includes all subdomains
- Preload-ready (eligible for HSTS preload list)

## Verification Checklist

### Local Development

1. **Start dev server:**
   ```bash
   pnpm dev
   ```

2. **Open Chrome DevTools:**
   - Navigate to http://localhost:3000
   - Open DevTools (F12 or Cmd+Option+I)
   - Go to Network tab
   - Reload page (Cmd+R)

3. **Check headers:**
   - Select the first document request (localhost:3000)
   - Click "Headers" tab
   - Scroll to "Response Headers"
   - Verify presence of:
     - ✅ `content-security-policy`
     - ✅ `x-frame-options: DENY`
     - ✅ `x-content-type-options: nosniff`
     - ✅ `referrer-policy: strict-origin-when-cross-origin`
     - ✅ `permissions-policy`
     - ⚠️ `strict-transport-security` (should NOT be present in dev)

### Production Deployment

1. **Deploy to Vercel/production environment**

2. **Check headers on deployed site:**
   - Open Chrome DevTools on production URL
   - Follow same steps as local development
   - Additional verification: `strict-transport-security` should be present

3. **Use online scanner (optional):**
   ```
   https://securityheaders.com
   ```
   - Enter your production URL
   - Review the score and recommendations
   - Note: Some recommendations (like removing 'unsafe-inline') require architectural changes

## Common Issues

### CSP Violations in Console

**Symptom:** Console errors like "Refused to load... because it violates CSP"

**Solution:**
1. Identify the blocked resource domain
2. Add to appropriate CSP directive in `next.config.ts`
3. Example: For new analytics provider at `https://analytics.example.com`:
   ```typescript
   "connect-src 'self' https://analytics.example.com https://us.i.posthog.com ..."
   ```

### HSTS Not Working in Production

**Symptom:** HSTS header missing on production

**Solution:**
1. Verify `NODE_ENV=production` is set
2. Check if reverse proxy (Vercel/Cloudflare) is overriding headers
3. Most platforms set HSTS at edge - our header is defensive redundancy

### Next.js Hydration Errors After CSP Changes

**Symptom:** "Hydration failed" errors after tightening CSP

**Solution:**
- Next.js requires `'unsafe-inline'` and `'unsafe-eval'` for development
- For production hardening, implement nonce-based CSP (future task)
- See: https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy

## Architecture Notes

### Why next.config.ts?

Security headers are static and apply broadly across all routes, making `next.config.ts` the right place for configuration. This approach:
- ✅ Simple and maintainable
- ✅ Applied consistently at build time
- ✅ No runtime overhead
- ✅ Easy to audit

### When to Use Middleware?

Use `src/middleware.ts` for **dynamic** header logic that varies by:
- User authentication state
- Route-specific requirements
- A/B testing scenarios
- Feature flags

For this SaaS application, static headers in `next.config.ts` are sufficient.

## Future Improvements

1. **Nonce-based CSP:** Remove `'unsafe-inline'` by using nonces for inline scripts
2. **Subresource Integrity (SRI):** Add integrity checks for external scripts
3. **Report-Only Mode:** Test new CSP policies with `Content-Security-Policy-Report-Only`
4. **CSP Reporting:** Send violation reports to monitoring endpoint for analysis

## References

- [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/)
- [MDN: Content-Security-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
- [Next.js: Content Security Policy](https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy)
- [Security Headers Scanner](https://securityheaders.com)
