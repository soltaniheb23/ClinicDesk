// Security headers for the deployed client (CD-24, docs/security-review.md). vercel.json is
// JSON and cannot hold comments, so the rules for it live here:
// - connect-src must list the API origin each deployed build talks to (VITE_API_URL on
//   Vercel). There are two (CD-28, docs/deployment.md): the staging API and the production
//   API. Both Vercel projects deploy this same vercel.json, so both origins are listed. If a
//   Render URL changes, update connect-src in vercel.json, or every API call is blocked by the
//   browser. Never guess a URL: copy it from the Render dashboard.
// - connect-src also lists Sentry's ingest hosts (CD-25, docs/monitoring.md), and nothing
//   else: the browser SDK sends error events there when VITE_SENTRY_DSN is set. These three
//   are the only wildcards allowed anywhere in the policy.
// - The build only loads its own files: fonts are self-hosted (@fontsource), there are no
//   inline scripts or styles, so 'unsafe-inline' and 'unsafe-eval' are never needed.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The real Render service URLs (VITE_API_URL on Vercel). When a Render service URL changes,
// change connect-src in client/vercel.json and these constants together.
// Staging: Render service clinicdesk-api, deploys from main.
const STAGING_API_ORIGIN = 'https://clinicdesk-api-2uh0.onrender.com';
// Production: Render service clinicdesk-api-prod, deploys from release.
const PRODUCTION_API_ORIGIN = 'https://clinicdesk-0g2v.onrender.com';

// Sentry's ingest hosts (CD-25): the DSN's host is o<org>.ingest[.<region>].sentry.io.
const SENTRY_INGEST_HOSTS = [
  'https://*.ingest.sentry.io',
  'https://*.ingest.de.sentry.io',
  'https://*.ingest.us.sentry.io',
];

const vercel = JSON.parse(readFileSync(join(import.meta.dirname, '../../vercel.json'), 'utf8'));
const rule = vercel.headers.find((entry) => entry.source === '/(.*)');
const headers = Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
const csp = Object.fromEntries(
  headers['Content-Security-Policy'].split(';').map((directive) => {
    const [name, ...values] = directive.trim().split(/\s+/);
    return [name, values];
  }),
);

describe('vercel.json security headers', () => {
  it('applies to every route and keeps the SPA rewrite', () => {
    expect(rule).toBeTruthy();
    expect(vercel.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }]);
  });

  it('sets the basic headers', () => {
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    for (const feature of ['camera', 'microphone', 'geolocation']) {
      expect(headers['Permissions-Policy']).toContain(`${feature}=()`);
    }
  });

  it('only allows the app itself to load scripts, styles, fonts and images', () => {
    for (const directive of ['default-src', 'script-src', 'style-src', 'font-src', 'img-src']) {
      expect(csp[directive]).toEqual(["'self'"]);
    }
    expect(csp['object-src']).toEqual(["'none'"]);
    expect(csp['base-uri']).toEqual(["'self'"]);
    expect(csp['form-action']).toEqual(["'self'"]);
    expect(csp['frame-ancestors']).toEqual(["'none'"]);
  });

  it('lets the app call itself, the staging and production APIs and Sentry ingest, nothing else', () => {
    expect(csp['connect-src']).toEqual([
      "'self'",
      STAGING_API_ORIGIN,
      PRODUCTION_API_ORIGIN,
      ...SENTRY_INGEST_HOSTS,
    ]);
    expect(headers['Content-Security-Policy']).toContain(
      `connect-src 'self' ${STAGING_API_ORIGIN} ${PRODUCTION_API_ORIGIN} ${SENTRY_INGEST_HOSTS.join(' ')};`,
    );
  });

  it('allows no wildcard in connect-src except the Sentry ingest hosts', () => {
    for (const source of csp['connect-src']) {
      expect(source).not.toMatch(/^[a-z]+:$/);
      if (SENTRY_INGEST_HOSTS.includes(source)) continue;
      expect(source).not.toContain('*');
    }
    for (const host of SENTRY_INGEST_HOSTS) {
      expect(host).toMatch(/^https:\/\/\*\.ingest\.([a-z]{2}\.)?sentry\.io$/);
    }
  });

  it('never uses wildcards, unsafe-inline, unsafe-eval or third-party font hosts', () => {
    let policy = headers['Content-Security-Policy'];
    for (const host of SENTRY_INGEST_HOSTS) policy = policy.replace(` ${host}`, '');
    expect(policy).not.toMatch(/\*|unsafe-inline|unsafe-eval|data:|fonts\.(googleapis|gstatic)/);
  });
});
