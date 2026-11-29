// Keeps docs/openapi.yaml up to date with the real Express routes (CD-29, docs/deployment.md
// "API documentation"). Fails when a method + path exists in the code but not in the spec, or
// in the spec but not in the code. Path parameters are compared by position, so
// /tickets/:ticketId/attachments in Express matches /tickets/{id}/attachments in the spec.
//
// Express has no public API to list its routes, so this reads the internal router stack
// (Express 5, router 2.x: app.router.stack, layer.route, layer.handle.stack, layer.rawPath).
// That is not a stable API. When an Express upgrade changes it, this test must fail with a
// clear message, never pass with an empty or partial list: readRoutes throws on anything it
// does not understand, and the sanity checks below fail if too few routes are found.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { parse } = require('yaml');

process.env.CLIENT_ORIGIN = 'https://clinicdesk.vercel.app';
const app = require('../src/app');

const SPEC_PATH = join(__dirname, '../../docs/openapi.yaml');
const API_PREFIX = '/api/v1';
const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'];

// Route definitions that are deliberately not in the spec, as "METHOD /path" (Express form,
// full path), each with the reason. Keep this list short; most entries are a smell.
const INTENTIONAL_EXCEPTIONS = {
  // None today. The app-level rate limiters (app.post('/api/v1/auth/login', loginLimiter), the
  // same for register and the attachment upload) are registered as routes, but each one has a
  // real route with the same method and path, which the spec documents.
};

const STACK_CHANGED =
  'Could not read the Express routes: the internal router stack is not what this test ' +
  'expects (Express 5 / router 2.x). Update readRoutes in tests/openapiRoutes.test.js for ' +
  'the installed Express version. Do not skip this test.';

// Every parameter becomes "{}", so only the position counts: /tickets/:id -> /tickets/{}.
function normalizeExpressPath(path) {
  return path.replace(/:[A-Za-z0-9_]+/g, '{}').replace(/\/+$/, '') || '/';
}

function normalizeSpecPath(path) {
  return path.replace(/\{[^}]+\}/g, '{}').replace(/\/+$/, '') || '/';
}

// Walks the router stack and returns "METHOD /full/path" strings. Throws on any layer it does
// not understand instead of skipping it.
function readRoutes(router, prefix = '') {
  if (!router || !Array.isArray(router.stack)) throw new Error(STACK_CHANGED);

  const routes = [];
  for (const layer of router.stack) {
    if (layer.route) {
      const { path, methods } = layer.route;
      if (typeof path !== 'string' || !methods || typeof methods !== 'object') {
        throw new Error(`${STACK_CHANGED} (a route layer has no string path or methods)`);
      }
      const names = Object.keys(methods).filter((name) => methods[name] && name !== '_all');
      if (names.length === 0) throw new Error(`${STACK_CHANGED} (route ${path} has no methods)`);
      for (const method of names) routes.push(`${method.toUpperCase()} ${prefix}${path}`);
    } else if (layer.handle && Array.isArray(layer.handle.stack)) {
      // A mounted router (app.use('/api/v1/tickets', ticketsRouter)).
      if (typeof layer.rawPath !== 'string') {
        throw new Error(`${STACK_CHANGED} (a mounted router has no string rawPath)`);
      }
      routes.push(...readRoutes(layer.handle, `${prefix}${layer.rawPath}`));
    } else if (typeof layer.handle !== 'function') {
      throw new Error(`${STACK_CHANGED} (a layer has no handler)`);
    }
    // Otherwise plain middleware (helmet, CORS, the JSON parser, the 404 and error handlers).
  }
  return routes;
}

function codeRoutes() {
  const all = readRoutes(app.router);
  return new Set(
    all
      .filter((route) => !(route in INTENTIONAL_EXCEPTIONS))
      .map((route) => {
        const [method, path] = route.split(' ');
        return `${method} ${normalizeExpressPath(path)}`;
      }),
  );
}

// /health has its own servers block (the API root); every other path is under /api/v1.
function specRoutes() {
  const spec = parse(readFileSync(SPEC_PATH, 'utf8'));
  const routes = new Set();
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    const atRoot = Array.isArray(item.servers) && item.servers.length > 0;
    const fullPath = atRoot ? path : `${API_PREFIX}${path}`;
    for (const method of HTTP_METHODS) {
      if (item[method]) routes.add(`${method.toUpperCase()} ${normalizeSpecPath(fullPath)}`);
    }
  }
  return routes;
}

describe('docs/openapi.yaml matches the Express routes', () => {
  const inCode = codeRoutes();
  const inSpec = specRoutes();

  it('reads a plausible number of routes from Express and from the spec', () => {
    // Fails loudly if the stack walk silently found nothing (or almost nothing).
    expect(inCode.size).toBeGreaterThanOrEqual(20);
    expect(inCode).toContain('GET /health');
    expect(inCode).toContain('POST /api/v1/auth/login');
    expect(inCode).toContain('GET /api/v1/tickets/{}/attachments/{}');
    expect(inSpec.size).toBeGreaterThanOrEqual(20);
  });

  it('documents every route the code has', () => {
    const missing = [...inCode].filter((route) => !inSpec.has(route)).sort();
    expect({ missingFromSpec: missing }).toEqual({ missingFromSpec: [] });
  });

  it('documents no route the code does not have', () => {
    const extra = [...inSpec].filter((route) => !inCode.has(route)).sort();
    expect({ notInCode: extra }).toEqual({ notInCode: [] });
  });

  it('only lists exceptions that still exist in the code', () => {
    const all = new Set(readRoutes(app.router));
    const stale = Object.keys(INTENTIONAL_EXCEPTIONS).filter((route) => !all.has(route));
    expect({ staleExceptions: stale }).toEqual({ staleExceptions: [] });
  });

  it('fails loudly when the router stack cannot be read', () => {
    expect(() => readRoutes(undefined)).toThrow(/Could not read the Express routes/);
    expect(() =>
      readRoutes({ stack: [{ route: { path: /regex/, methods: { get: true } } }] }),
    ).toThrow(/Could not read the Express routes/);
    expect(() => readRoutes({ stack: [{ handle: { stack: [] } }] })).toThrow(
      /Could not read the Express routes/,
    );
  });

  it('compares path parameters by position, not by name', () => {
    expect(normalizeExpressPath('/api/v1/tickets/:ticketId/attachments/:attachmentId')).toBe(
      normalizeSpecPath('/api/v1/tickets/{id}/attachments/{attachmentId}'),
    );
  });
});

describe('docs/openapi.yaml is complete', () => {
  const spec = parse(readFileSync(SPEC_PATH, 'utf8'));
  const tagNames = new Set(spec.tags.map((tag) => tag.name));
  const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
    HTTP_METHODS.filter((method) => item[method]).map((method) => ({
      name: `${method.toUpperCase()} ${path}`,
      path,
      operation: item[method],
    })),
  );

  it('is final: no draft wording, the server version, and the three servers', () => {
    const { version } = require('../package.json');
    expect(spec.info.version).toBe(version);
    expect(spec.info.description).not.toMatch(/draft/i);
    expect(spec.servers.map((server) => server.url)).toEqual([
      'https://clinicdesk-0g2v.onrender.com/api/v1',
      'https://clinicdesk-api-2uh0.onrender.com/api/v1',
      'http://localhost:3000/api/v1',
    ]);
    expect(spec.paths['/health'].servers.map((server) => server.url)).toEqual([
      'https://clinicdesk-0g2v.onrender.com',
      'https://clinicdesk-api-2uh0.onrender.com',
      'http://localhost:3000',
    ]);
  });

  it('gives every operation an operationId, a summary, a known tag and its security rule', () => {
    const problems = [];
    for (const { name, operation } of operations) {
      if (!operation.operationId) problems.push(`${name}: no operationId`);
      if (!operation.summary) problems.push(`${name}: no summary`);
      if (!operation.tags?.length || !operation.tags.every((tag) => tagNames.has(tag))) {
        problems.push(`${name}: no tag, or a tag that is not in the tags list`);
      }
      if (!Array.isArray(operation.security)) problems.push(`${name}: no explicit security`);
    }
    expect(problems).toEqual([]);
  });

  it('lists the error responses that really occur', () => {
    const problems = [];
    for (const { name, path, operation } of operations) {
      const codes = Object.keys(operation.responses);
      const isProtected = operation.security.length > 0;
      if (isProtected && !codes.includes('401')) problems.push(`${name}: no 401`);
      // The global limiter covers every /api/v1 route; /health is outside it.
      if (path !== '/health' && !codes.includes('429')) problems.push(`${name}: no 429`);
      // express.json() runs for every route: a JSON body can be invalid (400) or too large (413).
      if (operation.requestBody?.content?.['application/json']) {
        if (!codes.includes('400')) problems.push(`${name}: no 400`);
        if (!codes.includes('413')) problems.push(`${name}: no 413`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('has examples for the main endpoints', () => {
    const hasExample = (media) => Boolean(media?.example ?? media?.examples);
    const json = (path, method, code) =>
      spec.paths[path][method].responses[code].content['application/json'];
    expect(hasExample(spec.paths['/auth/login'].post.requestBody.content['application/json'])).toBe(
      true,
    );
    expect(hasExample(json('/auth/login', 'post', '200'))).toBe(true);
    expect(hasExample(spec.paths['/tickets'].post.requestBody.content['application/json'])).toBe(
      true,
    );
    expect(hasExample(json('/tickets', 'post', '201'))).toBe(true);
    expect(hasExample(json('/tickets', 'get', '200'))).toBe(true);
    expect(hasExample(json('/metrics', 'get', '200'))).toBe(true);
  });

  it('never holds a real-looking token, secret or connection string', () => {
    const text = readFileSync(SPEC_PATH, 'utf8');
    expect(text).not.toMatch(/mongodb(\+srv)?:\/\//);
    expect(text).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./);
    expect(text).not.toMatch(/ingest(\.[a-z]{2})?\.sentry\.io/);
  });
});
