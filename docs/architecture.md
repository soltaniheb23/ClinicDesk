# Architecture

How ClinicDesk fits together: the parts, the two environments, how a change reaches
production, the path of one request through the API, and where each concern lives in the
code. The short version with the diagrams is in the [README](../README.md#architecture).

## Components

| Part | What it is | Where |
|---|---|---|
| Client | React 19 single-page app built with Vite, React Router 7. Static files on Vercel. | `client/` |
| API | Node.js and Express 5 REST API under `/api/v1`, plus `GET /health`. One web service on Render (free plan). | `server/` |
| Database | MongoDB Atlas (free cluster), used through Mongoose. Attachments are stored in the same database with GridFS. | `server/src/models/`, `server/src/db.js` |
| Error monitoring | Sentry, one project for the API (`clinicdesk-api`) and one for the client (`clinicdesk-client`). Off without a DSN. | [monitoring](monitoring.md) |
| Email | SMTP through Nodemailer, on new tickets and replies. On in staging (Mailtrap sandbox), off in production. | [notifications](notifications.md) |
| CI | GitHub Actions: `Server (lint + test)` and `Client (lint + test + build)`. | `.github/workflows/ci.yml`, [testing](testing.md) |
| API docs | Swagger UI built from `docs/openapi.yaml`, published on GitHub Pages from `main`. | `.github/workflows/api-docs.yml`, <https://soltaniheb23.github.io/ClinicDesk/> |

## Environments and the release flow

There are two environments with the same code and nothing shared except the two Sentry
projects. Full details, variables, the release checklist and rollback are in
[deployment](deployment.md).

| | Staging | Production |
|---|---|---|
| Git branch | `main` | `release` |
| Client (Vercel) | <https://clinic-desk-sable.vercel.app> | <https://clinic-desk-b9eh.vercel.app> |
| API (Render) | `clinicdesk-api`, <https://clinicdesk-api-2uh0.onrender.com> | `clinicdesk-api-prod`, <https://clinicdesk-0g2v.onrender.com> |
| Database (Atlas) | the staging project | the separate project "ClinicDesk Production" |
| Sentry environment | `staging` | `production` |
| Email | on (Mailtrap sandbox) | off |

```mermaid
flowchart LR
  pr["Pull request"] -->|"CI green, review"| main["main"]
  main -->|"auto-deploy"| staging["Staging<br/>clinicdesk-api + staging client"]
  main -->|"tested on staging:<br/>git merge --ff-only"| release["release"]
  release -->|"auto-deploy"| production["Production<br/>clinicdesk-api-prod + production client"]
  main -->|"spec changed"| pages["GitHub Pages<br/>API docs"]
```

1. Every change is a pull request into `main`. CI must be green; nobody pushes to `main`
   directly ([CONTRIBUTING](../CONTRIBUTING.md)).
2. A merge to `main` deploys staging (Render service `clinicdesk-api` from `render.yaml`, and
   the staging Vercel project).
3. Once tested on staging, `release` is fast-forwarded to that exact commit. Nobody commits to
   `release` or opens a pull request into it.
4. Render (`clinicdesk-api-prod`) and the production Vercel project deploy `release`.
5. `GET /health` answers `{ status, environment, release }`, so one request shows which
   environment and which commit is running.
6. Rollback is per layer (Render, Vercel, the `release` branch, the database), in
   [deployment](deployment.md#rollback).

## The client

- `client/src/router.jsx`: the routes. Public: `/login`, `/register`, `/health-check`. After
  login (`ProtectedRoute`): `/tickets`, `/tickets/new`, `/tickets/:id`, and for admins
  `/admin/users`, `/audit-log` and `/metrics`. `/` redirects to `/tickets`.
- `client/src/auth/session.js`: the session (token and user) in memory, mirrored to
  `sessionStorage` so a page refresh keeps the user logged in. The trade-off is written in the
  file and in the [security review](security-review.md) (finding T4, roadmap CD-41).
- `client/src/api/`: a small `fetch` wrapper. It sends the bearer token, turns the API's
  uniform error shape into an `ApiError` (status, code, message, details), and logs the user
  out when a request that carried a token gets a 401. It calls `VITE_API_URL`; when that is
  empty (local development) the Vite proxy forwards `/api` to `http://localhost:3000`.
- `client/src/monitoring/`: Sentry for the browser, with the same scrubbing rules as the API,
  and the error boundary that shows "Something went wrong" with a Reload button.
- `client/vercel.json`: the SPA rewrite and the security headers. Its CSP `connect-src` lists
  exactly the two APIs and the Sentry ingest hosts (`client/src/security/vercelHeaders.test.js`
  checks the exact value).
- Role checks in the client only decide what is shown. The API checks every request again.

## The request path inside the API

`server/src/server.js` checks the environment (`getStartupErrors` in `server/src/config.js`),
initialises Sentry when `SENTRY_DSN` is set, connects to MongoDB and starts the app. Any
startup error stops the process. Inside `createApp` (`server/src/app.js`) a request passes
these steps in this order:

```mermaid
flowchart TD
  req["Request"] --> helmet["1. helmet<br/>security headers, JSON-only CSP"]
  helmet --> cors["2. CORS allowlist<br/>exact CLIENT_ORIGIN match"]
  cors --> health{"GET /health?"}
  health -->|yes| hres["status, environment, release<br/>(never rate limited)"]
  health -->|no| limits["3. Rate limits<br/>global /api/v1, then login, register, upload"]
  limits --> json["4. express.json<br/>32 KB body limit"]
  json --> auth["5. Router: authenticate, requireRole"]
  auth --> zod["6. zod validation"]
  zod --> handler["7. Handler<br/>Mongoose, audit log, email"]
  handler --> ok["JSON response"]
  json -.->|"bad JSON, too large"| err["8. Error handler<br/>400, 413, 500"]
  handler -.->|"unexpected error"| err
  err -.->|"500 only"| sentry["Sentry captureError"]
  auth -.->|"no route"| nf["JSON 404"]
```

1. **helmet** (first, so even 404s and errors get it): HSTS, `nosniff`, `X-Frame-Options`,
   `Referrer-Policy`, and the CSP `default-src 'none'; frame-ancestors 'none'`, because the API
   only returns JSON.
2. **CORS allowlist**: the request's `Origin` is echoed only on an exact match with
   `CLIENT_ORIGIN`; `*` is refused at startup. `Vary: Origin` on every response.
3. **Rate limits** (`server/src/security/rateLimit.js`): every `/api/v1` request counts toward
   the global limit (300 per 15 minutes per client), then failed logins (10 per 15 minutes),
   registrations (5 per hour) and attachment uploads (20 per 15 minutes) have their own. On
   Render the client key is Cloudflare's `CF-Connecting-IP`
   ([deployment](deployment.md#rate-limit-client-key-on-render-cloudflare)). The counters are
   in memory.
4. **Body parser**: `express.json` with a 32 KB limit. Attachment uploads are multipart and are
   read later by multer inside their router (2 MB per file).
5. **Routers** (`server/src/routes/`): `authenticate` checks the JWT (HS256 only), then loads
   the user from the database, so a role change or deactivation applies on the next request.
   `requireRole` guards the admin and agent routes; ticket access for customers is checked
   per ticket (`canAccessOwnedResource`), and another customer's ticket is a 404.
6. **zod validation**: bodies and query strings are parsed with zod schemas. Unknown,
   repeated or operator-style query keys (`status[$ne]`) are a `400 VALIDATION_ERROR` with one
   `details` entry per field.
7. **Handler**: Mongoose queries and guarded updates (a conflict is a 409), then
   `recordAudit` for security-relevant actions and the email notifier (not awaited, so it
   never changes the answer).
8. **Error handler**: invalid JSON is a 400, a too-large body a 413, anything unexpected a
   `500 INTERNAL_ERROR` without details. Only the 500 branch is reported to Sentry
   (`captureError`), scrubbed of personal data. Unknown paths get a JSON 404.

Every error has the same shape: `{ "error": { "code", "message", "details"? } }`. The full
contract is [`openapi.yaml`](openapi.yaml), published at
<https://soltaniheb23.github.io/ClinicDesk/>.

## Data model

Users, tickets, comments, attachments (metadata plus GridFS files) and audit log entries.
The ER diagram and the rules are in [er-diagram](er-diagram.md); attachment storage is
explained in [decision CD-18](decisions/CD-18-attachment-storage.md).

## Where each concern lives

| Concern | Code | Doc |
|---|---|---|
| Startup checks (env validation) | `server/src/config.js`, `server/src/server.js` | [deployment](deployment.md#server-settings-reference) |
| Middleware order, CORS, error handler, `/health` | `server/src/app.js` | this page |
| Login, tokens, passwords | `server/src/auth/` (`authenticate.js`, `authorize.js`, `token.js`, `password.js`) | [roles and permissions](roles-and-permissions.md) |
| Rate limits | `server/src/security/rateLimit.js` | [security review](security-review.md) |
| Validation | zod schemas in the routes, `server/src/validation.js`, `server/src/queryParams.js`, `server/src/tickets/listQuery.js` | [ticket list](ticket-list.md) |
| Models | `server/src/models/` | [er-diagram](er-diagram.md) |
| Status workflow | `server/src/tickets/statusWorkflow.js` | [status workflow](status-workflow.md) |
| Assignment, comments | `server/src/routes/tickets.js` | [assignment](assignment.md), [comments](comments.md) |
| SLA timers | `server/src/sla/` | [SLA](sla.md) |
| Attachments | `server/src/attachments/`, `server/src/routes/attachments.js` | [attachments](attachments.md) |
| Audit log | `server/src/audit/record.js`, `server/src/routes/auditLogs.js` | [audit log](audit-log.md) |
| User management | `server/src/routes/users.js` | [user management](user-management.md) |
| Team metrics | `server/src/metrics/`, `server/src/routes/metrics.js` | [metrics](metrics.md) |
| Email | `server/src/notifications/` | [notifications](notifications.md) |
| Error monitoring | `server/src/monitoring/`, `client/src/monitoring/` | [monitoring](monitoring.md) |
| Client routes, session, API client | `client/src/router.jsx`, `client/src/auth/`, `client/src/api/` | this page |
| Client security headers | `client/vercel.json` | [security review](security-review.md) |
| Design and layout | `client/src/tokens.css`, `client/src/style.css` | [design tokens](design-tokens.md), [responsive](responsive/README.md) |

## How multi-tenancy would fit (CD-37, planned)

**Not built.** ClinicDesk v1 serves one clinic: there is no clinic model and no clinic field
on any record. Trello ticket CD-37 (v2 backlog) plans clinic isolation with this design:

- **Shared database, a clinic reference on every record** (row-level isolation). A `Clinic`
  model (name, slug), and a clinic reference on `User`, `Ticket` and `Comment`. The ticket
  lists collection per tenant and database per tenant as the alternatives.
- The clinic id goes into the JWT. Registration happens with a clinic code or an invitation
  from that clinic's admin.
- **One central place adds the clinic to every query**, so no route can forget it.
- Email addresses become unique per clinic instead of globally.
- Isolation tests for every route: clinic A never sees clinic B's tickets, comments, users or
  agents, foreign data is a 404, and totals and filters stay correct.
- A design document (`docs/multi-tenancy.md`) with the chosen design, the alternatives, the
  trade-offs and the risks is part of the ticket and does not exist yet.
