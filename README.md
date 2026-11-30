# ClinicDesk

A helpdesk for a small clinic: staff report IT, facility and account problems as tickets, and
agents work them through a clear status workflow with SLA timers, internal notes and an audit
log.

[![CI](https://github.com/soltaniheb23/ClinicDesk/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/soltaniheb23/ClinicDesk/actions/workflows/ci.yml)
[![API docs](https://github.com/soltaniheb23/ClinicDesk/actions/workflows/api-docs.yml/badge.svg?branch=main)](https://soltaniheb23.github.io/ClinicDesk/)

**Live demo:** <https://clinic-desk-b9eh.vercel.app> · **API docs:**
<https://soltaniheb23.github.io/ClinicDesk/> · **Case study:**
<https://soltaniheb23.github.io/ClinicDesk/case-study/> ([source](docs/case-study.md))
The API runs on Render's free plan and sleeps when idle, so the first request can take up to
about a minute.

**Try it:** register as a customer and create a ticket. Agent and admin roles are given by an
admin, so staff features are not open to self-registration.

![The ticket list as an agent: a title search for "printer", status, priority, category, assignee and sort filters, and a table of tickets with status and priority badges, assignee and created date](docs/responsive/ticket-list-1280.png)

**Status:** v1.0.0 released ([release notes](docs/release-notes/v1.0.0.md) ·
[changelog](CHANGELOG.md) · [retro](docs/retro.md)): planned as a 6-week simulated mini company
(sprints, PRs, CI/CD, change requests, production release) and built between 21 and 29 November
2026, from the first commit to the production release `4455f0c`. Tracked on Trello as tickets
CD-1 to CD-53 in sprints 0, 1, 2 and Release Week; v1 is CD-1 to CD-36 without the dropped demo
video (CD-31), plus the bug fixes CD-46 and CD-47, and the rest is the
[roadmap](#roadmap-v2).

## Highlights

- **3 roles** (customer, agent, admin), enforced by the API on every request; every protected
  route is tested against every role.
- **5-step ticket workflow** (open, in progress, waiting, resolved, closed) with guarded
  updates: a change made by someone else in the meantime is a `409`, never a silent overwrite.
- **SLA timers per priority**, from 1 h first response and 4 h resolution (urgent) to 24 h and
  120 h (low), with "due soon" and "breached" states and an SLA filter for agents.
- **1,059 server tests** (Jest, Supertest, in-memory MongoDB) and **284 client tests**
  (Vitest, Testing Library); CI fails below 80% server coverage (currently 97.85% of
  statements).
- **Attachments checked by content**: PNG, JPEG or PDF detected from the file's first bytes,
  2 MB per file, 3 per upload, 5 per ticket, served only through the ticket's access check.
- **Security review against the OWASP Top 10**: helmet with a JSON-only CSP, an exact CORS
  allowlist, and rate limits (10 failed logins per 15 minutes per client).
- **Append-only audit log** of 9 kinds of actions (logins, failed logins, status, assignment,
  attachment and user changes), readable by admins only.
- **Two environments with a written rollback**: staging from `main`, production from
  `release`; `GET /health` shows the environment and the deployed commit. 23 API operations
  documented in OpenAPI, and a test fails when the spec and the routes differ.

## Features

The problem: clinic staff sent support requests by phone and email, and requests got lost.
ClinicDesk gives them one place to create, track and resolve tickets.

Everything below is built and deployed. Planned work is under [Roadmap (v2)](#roadmap-v2).

**Customers**

- Register, log in and log out; the session ends when the tab is closed.
  ([roles and permissions](docs/roles-and-permissions.md))
- Create tickets with a title, description, category and priority, and see only their own
  tickets. ([ticket list](docs/ticket-list.md))
- Filter, search and sort their tickets, and page through them. ([ticket list](docs/ticket-list.md))
- Comment on their own tickets until they are closed; internal notes are never shown to them.
  ([comments](docs/comments.md))
- Attach files to their own tickets, download them, and delete the files they uploaded.
  ([attachments](docs/attachments.md))
- Close their own ticket once it is resolved. ([status workflow](docs/status-workflow.md))
- Get an email when staff reply (when email is on). ([notifications](docs/notifications.md))

**Agents** (everything customers can do, on all tickets)

- See all tickets, filter by assignee (`me`, unassigned, a person) and by SLA state.
  ([ticket list](docs/ticket-list.md), [SLA](docs/sla.md))
- Move tickets through the workflow and reopen resolved ones.
  ([status workflow](docs/status-workflow.md))
- Claim a ticket or release their own. ([assignment](docs/assignment.md))
- Write internal notes that customers never see; the first public reply stops the
  first-response timer. ([comments](docs/comments.md), [SLA](docs/sla.md))
- Get an email for new tickets and customer replies (when email is on).
  ([notifications](docs/notifications.md))

**Admins** (everything agents can do)

- Assign tickets to any active agent or admin. ([assignment](docs/assignment.md))
- Manage users: create users with any role, change roles, deactivate and reactivate, with
  safeguards for their own account and the last admin. ([user management](docs/user-management.md))
- Read the audit log with filters by action, person, type and date. ([audit log](docs/audit-log.md))
- See team metrics: open tickets, average resolution time, SLA counts and tickets per agent
  for 7, 30 or 90 days or all time. ([metrics](docs/metrics.md))
- Delete any attachment, and send a Sentry test error. ([attachments](docs/attachments.md),
  [monitoring](docs/monitoring.md))

**For everyone:** a responsive layout from 360 px phones to desktop, also at 200% zoom
([responsive](docs/responsive/README.md)).

### Screenshots

The screenshots were captured for CD-36 (responsive layout) with sample data, before the SLA
badges, attachments and the metrics page were added, so those parts are not shown.

| Ticket detail (agent, desktop) | Ticket detail (phone, 360 px) |
|---|---|
| ![Ticket detail as an agent: an urgent ticket in progress with a status select and Change status button, "Assigned to Lena Berg" with an Unassign me button, the description, and a comment thread where the agent's internal note is highlighted](docs/responsive/ticket-detail-1280.png) | <img src="docs/responsive/ticket-detail-360.png" width="220" alt="The same ticket detail on a 360 px phone screen: the status control, assignment, description and comments stacked in one column"> |

![The New ticket form as a customer: title, description, category and priority fields with Submit and Cancel buttons](docs/responsive/create-ticket-1280.png)

More sizes are in [docs/responsive](docs/responsive/README.md).

## Architecture

Two environments built from the same repository. `main` deploys staging; `release` is
fast-forwarded to a commit tested on staging and deploys production. Details:
[architecture](docs/architecture.md) and [deployment](docs/deployment.md).

```mermaid
flowchart TB
  browser["Browser<br/>customer, agent, admin"]

  subgraph github["GitHub: soltaniheb23/ClinicDesk"]
    main["branch main"]
    release["branch release<br/>fast-forward only"]
    ci["Actions CI<br/>Server (lint + test)<br/>Client (lint + test + build)"]
    pages["GitHub Pages<br/>API docs from main"]
  end

  subgraph staging["Staging"]
    vs["Vercel client<br/>clinic-desk-sable.vercel.app"]
    rs["Render API clinicdesk-api<br/>clinicdesk-api-2uh0.onrender.com"]
    ds[("MongoDB Atlas<br/>staging project")]
  end

  subgraph production["Production"]
    vp["Vercel client<br/>clinic-desk-b9eh.vercel.app"]
    rp["Render API clinicdesk-api-prod<br/>clinicdesk-0g2v.onrender.com"]
    dp[("MongoDB Atlas<br/>ClinicDesk Production")]
  end

  sentry["Sentry, org iheb-soltani, EU<br/>projects clinicdesk-client and clinicdesk-api<br/>environments staging and production"]
  smtp["SMTP: Mailtrap sandbox<br/>staging only, email off in production"]

  browser --> vs
  browser --> vp
  vs -->|"HTTPS /api/v1, CORS"| rs
  vp -->|"HTTPS /api/v1, CORS"| rp
  rs --> ds
  rp --> dp
  rs -->|"new ticket, reply"| smtp
  vs -.->|errors| sentry
  vp -.->|errors| sentry
  rs -.->|errors| sentry
  rp -.->|errors| sentry
  main -->|"pull requests, pushes"| ci
  main -->|"auto-deploy"| vs
  main -->|"auto-deploy"| rs
  main -->|"git merge --ff-only after staging test"| release
  release -->|"auto-deploy"| vp
  release -->|"auto-deploy"| rp
  main -->|"spec changes"| pages
```

A request inside the API passes these steps in the order of `server/src/app.js`:

```mermaid
flowchart LR
  req["Request"] --> helmet["helmet"]
  helmet --> cors["CORS allowlist"]
  cors --> limits["Rate limits"]
  limits --> json["express.json<br/>32 KB"]
  json --> auth["authenticate<br/>requireRole"]
  auth --> zod["zod validation"]
  zod --> handler["Route handler<br/>Mongoose"]
  handler --> res["JSON response"]
  handler -.->|"unexpected error"| err["Error handler<br/>uniform JSON error"]
  json -.->|"bad JSON, too large"| err
  err -.->|"500 only"| sentry["Sentry"]
```

`GET /health` answers right after CORS, before the rate limits. The data model is in
[docs/er-diagram.md](docs/er-diagram.md).

## Tech choices

Also in use: React Router, Nodemailer, multer, helmet, express-rate-limit, bcryptjs, ESLint
and Prettier in both apps, and GitHub Actions for CI. Versions are in `server/package.json`
and `client/package.json`.

The alternatives below are the realistic options for each choice and the trade-off against
them. Where a document in the repository records the comparison, it is linked.

| Choice | Why | Alternative considered |
|---|---|---|
| MongoDB Atlas + Mongoose | The project is a MERN stack. Mongoose schemas hold the enums and validators, and `populate` builds the `{ id, name }` user references the API returns. | PostgreSQL with Prisma: a relational schema, foreign keys and migrations would guard the user, ticket and comment links in the database itself. MongoDB kept a free managed cluster with GridFS for files in the same database, and Mongoose's `populate` covers the few references. |
| Express 5 | Rejected promises from `async` route handlers reach the error handler without a `try`/`catch` in every route, so every error leaves in one uniform JSON shape (`server/src/app.js`). | Fastify (faster, schema-based validation built in) or NestJS (modules and dependency injection, more structure). Both are heavier to learn and wire up for an API of 23 operations; Express has the largest middleware ecosystem (helmet, multer, express-rate-limit are all used here). |
| React 19 + Vite | A single-page app on static hosting; Vite's dev proxy forwards `/api` to the local API, and Vitest uses the same config. | Next.js: server rendering and file-based routes. Not needed for an app that is only usable after login, and it would need a Node server instead of static files on Vercel; the API is already a separate service. |
| JWT in `sessionStorage` | Survives a page refresh but is cleared when the tab closes, which matters on shared clinic computers ([`client/src/auth/session.js`](client/src/auth/session.js)). | `localStorage`: keeps the token on disk until it expires, worse on shared computers. An `httpOnly` cookie: page scripts cannot read it, but it needs CSRF protection and credentialed CORS; planned as [CD-41](#roadmap-v2) ([security review](docs/security-review.md) T4). |
| GridFS for attachments | Already there and survives deploys; files are only reachable through the API's access check ([decision CD-18](docs/decisions/CD-18-attachment-storage.md)). | Render's disk: deleted on every deploy. A public bucket (S3, R2): cheap and scales, but a public URL skips the ticket access check; signed URLs would need a new account and keys. GridFS uses the database quota instead. |
| Render + Vercel + Atlas free tiers | All three have free plans, so two full environments run without cost; the limits are written down (cold starts, no backups, the M0 storage quota) ([deployment](docs/deployment.md), [decision CD-18](docs/decisions/CD-18-attachment-storage.md)). | One paid platform for everything (for example a single VPS or a cloud provider): no cold starts and backups included, but a monthly cost and more to operate. Upgrading Atlas is the alternative that changes no code ([decision CD-18](docs/decisions/CD-18-attachment-storage.md)). |
| Sentry | Unexpected errors from the API and the browser in one place, scrubbed of personal data, off without a DSN ([monitoring](docs/monitoring.md)). | Only the Render and browser logs: free and no third party, but nothing groups errors, alerts or keeps them after a restart. Self-hosting an error tracker would avoid the third-party processor, at the cost of running it. |
| zod | Every body and query is validated; unknown or operator-style keys such as `status[$ne]` are a `400` ([security review](docs/security-review.md) A03). | Joi or Yup: similar schema validators. zod's parse-then-use style gives back clean, typed data and strips unknown body keys, which the routes rely on (for example a sent `role` is ignored on register). |
| Jest + Supertest (server), Vitest + Testing Library (client) | Server tests run against an in-memory MongoDB, so no database or `.env` is needed; Vitest shares the client's Vite setup ([testing](docs/testing.md)). | Cypress or Playwright end-to-end tests in a real browser would cover full flows across client and API; they are slower and need a running stack, so the full flows are covered by the [manual test script](docs/qa/manual-test-script.md) instead. Mocha + Chai for the server would need more pieces put together than Jest. |

## Trade-offs and known limits

- **Rate limits are kept in memory**, which is right for the single API instance but would not
  be shared across several. Planned: CD-39.
- **No automatic database backups** on the Atlas free tier. A release that changes data needs
  a `mongodump` first ([deployment](docs/deployment.md#database-backup-and-restore)).
- **No client source maps in Sentry**, so browser stack traces point into the minified bundle.
  Planned: CD-48.
- **Emails are lost if SMTP is down**: sending is best effort with no retry queue
  ([notifications](docs/notifications.md#failure-behaviour)). Planned: CD-49.
- **The session token is in `sessionStorage`** and readable by scripts on the page; the CSP
  makes XSS much harder but does not remove that. Planned: CD-41.
- **No password change or reset**, and temporary passwords set by an admin never expire.
  Planned: CD-38.
- **No token revocation besides deactivation**: a token stays valid until it expires (1 h by
  default); deactivating the user blocks it at once ([user management](docs/user-management.md#effect-on-sessions)).
- **One clinic only**: there is no tenant separation. Planned: CD-37.
- **Cold starts**: the free Render API sleeps when idle, so the first request can take up to
  about a minute.

## Roadmap (v2)

**Planned, not built.** These tickets are in the Trello backlog; none of them is part of v1.

**Multi-tenancy and scale**

- **CD-37 Multi-tenancy (clinic isolation):** v1 serves one clinic; this would let several
  clinics share ClinicDesk while one clinic can never see another's tickets, comments or
  users. Chosen design: a shared database, a clinic reference on
  every record, and one central place that adds the clinic to every query
  ([how it would fit](docs/architecture.md#how-multi-tenancy-would-fit-cd-37-planned)).
- **CD-39 Shared rate-limit store for several API instances:** the counters are in memory,
  per process, so with two or more instances the real limit grows with the number of
  instances.

**Security**

- **CD-38 Password change, reset and expiring temporary passwords:** users cannot change a
  password today, and an admin's temporary password never expires.
- **CD-40 Per-account login throttling and failed-login alerts:** the login limit is per
  client address, so an attacker with many addresses can keep guessing one account's
  password, and bursts of failed logins are recorded but nobody is told.
- **CD-41 Session token in an httpOnly cookie:** any script on the page can read the token in
  `sessionStorage`; an `httpOnly` cookie keeps it out of JavaScript entirely.
- **CD-44 Multi-factor authentication (TOTP) for admins:** admins can create users, change
  roles and read the audit log, but are protected by a password only.
- **CD-45 Audit log retention:** nothing is ever removed from the audit log, so it grows
  without limit, and an attacker can grow it on purpose with failed logins.

**Operations**

- **CD-42 Dependency updates and automated dependency checks:** today nothing alerts the team
  to new security advisories in the dependencies.
- **CD-43 Pin GitHub Actions to commit SHAs:** a moved or compromised action tag would run new
  code in CI.
- **CD-48 Client source maps in Sentry:** browser stack traces point into the minified bundle
  today, which makes client errors hard to read.
- **CD-49 Email notifications with a retry queue:** today a failed email is not sent later,
  so an SMTP outage loses notifications.

## Run it locally

Node.js 26 (the version CI uses) and a MongoDB database (local, or a free Atlas cluster). Two
terminals:

```sh
cd server && npm ci && cp .env.example .env   # set MONGODB_URI and JWT_SECRET in .env
npm run dev                                    # API on http://localhost:3000 (health: /health)
```

```sh
cd client && npm ci && npm run dev             # app on http://localhost:5173, /api is proxied
```

The server stops at startup with a clear message when a setting is missing or invalid
(`server/.env.example` lists them all). Register in the app, then make yourself admin once in
the database ([user management](docs/user-management.md#creating-the-first-admin)).

Tests and checks, in each folder: `npm run lint` and `npm test`; the client also has
`npm run build`. Server tests use an in-memory MongoDB, so they need no database or `.env`
([testing](docs/testing.md)). Deployment, both environments and rollback:
[docs/deployment.md](docs/deployment.md).

## Documentation

- [release-notes/v1.0.0.md](docs/release-notes/v1.0.0.md): the v1.0.0 release notes: what shipped, known issues, environments, how to verify
- [CHANGELOG.md](CHANGELOG.md): the changelog (Keep a Changelog), one entry per release
- [retro.md](docs/retro.md): the v1.0.0 retrospective: what went well, what didn't, start, stop, continue
- [case-study.md](docs/case-study.md): the case study (problem, process, decisions, change requests, incidents, lessons), published at <https://soltaniheb23.github.io/ClinicDesk/case-study/>
- [architecture.md](docs/architecture.md): components, environments, release flow, request path, where each concern lives
- [deployment.md](docs/deployment.md): environments, variables, release checklist, rollback, backups, first-time setup, server settings
- [openapi.yaml](docs/openapi.yaml): the API contract (OpenAPI 3), published at <https://soltaniheb23.github.io/ClinicDesk/>
- [api-site/](docs/api-site/package.json): the build of the published Swagger UI page
- [er-diagram.md](docs/er-diagram.md): the data model
- [roles-and-permissions.md](docs/roles-and-permissions.md): what each role may do and how it is enforced
- [status-workflow.md](docs/status-workflow.md): ticket statuses and allowed transitions
- [assignment.md](docs/assignment.md): claiming, releasing and assigning tickets
- [comments.md](docs/comments.md): comments, internal notes and the first response
- [ticket-list.md](docs/ticket-list.md): filters, search, sorting and paging of the ticket list
- [sla.md](docs/sla.md): SLA targets, states and who sees them
- [attachments.md](docs/attachments.md): upload limits, type detection, storage and download headers
- [user-management.md](docs/user-management.md): admin user management, safeguards and the first admin
- [audit-log.md](docs/audit-log.md): what is recorded, never recorded, and how to read it
- [metrics.md](docs/metrics.md): team metrics definitions and the admin-only decision
- [notifications.md](docs/notifications.md): email events, recipients and failure behaviour
- [monitoring.md](docs/monitoring.md): Sentry setup, what is reported and what is removed
- [security-review.md](docs/security-review.md): OWASP Top 10 review, rate-limit client key, findings
- [testing.md](docs/testing.md): what CI runs, server coverage, client testing notes
- [qa/bug-triage.md](docs/qa/bug-triage.md): every known problem with its priority and status (CD-27)
- [qa/manual-test-script.md](docs/qa/manual-test-script.md): the end-to-end manual test cases for customer, agent and admin flows
- [qa/regression-2026-11.md](docs/qa/regression-2026-11.md): the results of the November 2026 regression pass
- [post-mortems/](docs/post-mortems/README.md): blameless post-mortems with a template, starting with the [2026-11-29 bad `MONGODB_URI` drill](docs/post-mortems/2026-11-29-bad-mongodb-uri.md) (CD-26)
- [design-tokens.md](docs/design-tokens.md): colors, typography, spacing and breakpoints
- [responsive/](docs/responsive/README.md): responsive layout rules and screenshots
- [wireframes/](docs/wireframes/README.md): the original wireframes of the five main screens
- [decisions/CD-18-attachment-storage.md](docs/decisions/CD-18-attachment-storage.md): why attachments are stored in GridFS
- [change-requests/CD-21.md](docs/change-requests/CD-21.md): the email notifications change request
- [change-requests/CD-22.md](docs/change-requests/CD-22.md): the SLA timer change request
- [CONTRIBUTING.md](CONTRIBUTING.md): workflow, branch names, commit messages, Definition of Done

## Author

Iheb Soltani, Hamburg.
