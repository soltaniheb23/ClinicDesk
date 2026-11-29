const request = require('supertest');
process.env.CLIENT_ORIGIN = 'https://clinicdesk.vercel.app';
const app = require('../src/app');
const { createApp } = require('../src/app');

const COMMIT = '0123456789abcdef0123456789abcdef01234567';

async function health(env) {
  return request(
    createApp({ env: { CLIENT_ORIGIN: 'https://clinicdesk.vercel.app', ...env } }),
  ).get('/health');
}

describe('GET /health', () => {
  it('returns an ok status with the environment and no release outside Render', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', environment: 'test', release: null });
  });

  it('uses SENTRY_ENVIRONMENT and the first 7 characters of RENDER_GIT_COMMIT', async () => {
    const response = await health({
      NODE_ENV: 'production',
      SENTRY_ENVIRONMENT: 'staging',
      RENDER_GIT_COMMIT: COMMIT,
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', environment: 'staging', release: '0123456' });
  });

  it('falls back to NODE_ENV without SENTRY_ENVIRONMENT (unset, empty or blank)', async () => {
    for (const sentryEnvironment of [undefined, '', '   ']) {
      const response = await health({
        NODE_ENV: 'production',
        SENTRY_ENVIRONMENT: sentryEnvironment,
        RENDER_GIT_COMMIT: COMMIT,
      });

      expect(response.body).toEqual({
        status: 'ok',
        environment: 'production',
        release: '0123456',
      });
    }
  });

  it('returns release null without RENDER_GIT_COMMIT (unset or empty)', async () => {
    for (const commit of [undefined, '']) {
      const response = await health({
        NODE_ENV: 'production',
        SENTRY_ENVIRONMENT: 'production',
        RENDER_GIT_COMMIT: commit,
      });

      expect(response.body).toEqual({ status: 'ok', environment: 'production', release: null });
    }
  });

  it('never returns secrets, hosts, database names or connection strings', async () => {
    const response = await health({
      NODE_ENV: 'production',
      SENTRY_ENVIRONMENT: 'production',
      RENDER_GIT_COMMIT: COMMIT,
      MONGODB_URI: 'mongodb+srv://user:db-password@cluster0.example.mongodb.net/clinicdesk-prod',
      JWT_SECRET: 'a-jwt-secret-that-is-at-least-32-characters',
      SENTRY_DSN: 'https://public-key@o0.ingest.de.sentry.io/0',
      SMTP_PASS: 'smtp-password',
      RENDER_EXTERNAL_HOSTNAME: 'clinicdesk-api.example.onrender.com',
    });

    expect(Object.keys(response.body).sort()).toEqual(['environment', 'release', 'status']);
    expect(response.text).not.toMatch(
      /mongodb|db-password|clinicdesk-prod|jwt-secret|public-key|sentry\.io|smtp-password|onrender/,
    );
  });

  it('reads the environment once, when the app is built', async () => {
    const env = {
      NODE_ENV: 'production',
      SENTRY_ENVIRONMENT: 'staging',
      RENDER_GIT_COMMIT: COMMIT,
    };
    const builtApp = createApp({ env });
    env.SENTRY_ENVIRONMENT = 'production';
    delete env.RENDER_GIT_COMMIT;

    const response = await request(builtApp).get('/health');

    expect(response.body).toEqual({ status: 'ok', environment: 'staging', release: '0123456' });
  });
});

describe('GET /api/v1/hello', () => {
  it('returns a greeting for the frontend', async () => {
    const response = await request(app).get('/api/v1/hello');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Hello from ClinicDesk API' });
  });

  it('allows the configured frontend origin', async () => {
    const response = await request(app)
      .get('/api/v1/hello')
      .set('Origin', 'https://clinicdesk.vercel.app');

    expect(response.headers['access-control-allow-origin']).toBe('https://clinicdesk.vercel.app');
  });

  it('does not allow other frontend origins', async () => {
    const response = await request(app)
      .get('/api/v1/hello')
      .set('Origin', 'https://untrusted.example');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('CORS preflight', () => {
  it('allows the methods and headers the frontend needs for the configured origin', async () => {
    const response = await request(app)
      .options('/api/v1/auth/login')
      .set('Origin', 'https://clinicdesk.vercel.app')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('https://clinicdesk.vercel.app');
    expect(response.headers['access-control-allow-methods']).toBe(
      'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    );
    expect(response.headers['access-control-allow-headers']).toBe('Content-Type, Authorization');
    expect(response.headers.vary).toMatch(/Origin/);
  });

  it('does not allow a preflight from other origins', async () => {
    const response = await request(app)
      .options('/api/v1/auth/login')
      .set('Origin', 'https://untrusted.example')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    expect(response.headers['access-control-allow-methods']).toBeUndefined();
  });
});

describe('POST /api/v1/auth/login CORS', () => {
  it('returns the allowed origin header for the configured frontend', async () => {
    // An empty body fails validation before any database lookup, so no DB is needed here.
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://clinicdesk.vercel.app')
      .send({});

    expect(response.status).toBe(400);
    expect(response.headers['access-control-allow-origin']).toBe('https://clinicdesk.vercel.app');
  });
});
