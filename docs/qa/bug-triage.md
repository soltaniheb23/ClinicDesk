# Bug triage (CD-27)

Every known open problem in ClinicDesk v1, with a priority and what happens to it. Made for
the CD-27 regression pass (November 2026); add new rows here when the
[manual test script](manual-test-script.md) or anything else finds a problem.

## Priority rules

| Priority | Meaning | What happens |
|---|---|---|
| **Must** | Breaks a main flow (register, log in, create or work a ticket, admin user management), loses data, or is a security problem | Fixed before the release, in the ticket that found it |
| **Should** | Wrong or misleading, but there is a workaround | Fixed in this ticket if small, otherwise its own ticket |
| **Could** | Cosmetic or nice to have | Fixed when convenient, or left open |

**Status:** `open` (not done), `fixed` (changed in this or an earlier PR, or by hand in a
dashboard), `closed` (checked and nothing to change), `moved` (handed to the named ticket).

## How the list was made

1. The automated gate: server lint, server tests with coverage, the OpenAPI lint as CI runs
   it, client lint, client tests and the client build. All passed; the numbers are in
   [regression-2026-11.md](regression-2026-11.md).
2. A search of all tracked files for `TODO`, `FIXME`, `XXX` and `HACK` (none found) and for
   "temporary" markers (N1, N2).
3. A read of every client route and page (`client/src/router.jsx`, `client/src/pages/`, the
   ticket, user and audit components): every link points to an existing route, and every
   page and section that loads data has a loading and an error state, and lists have an
   empty state. Every error state has **Try again** except `/health-check` (N7). The other
   page findings are N3 to N5.
4. A check of B1 to B8 against the current code and docs (the "Notes" column says what was
   checked).

**Result: no Must item.** Nothing found breaks a main flow, loses data or is a security
problem, so no behaviour was changed in CD-27.

## Triage table

| ID | Title | Found in | Priority | Status | Owner | Ticket or PR | Notes |
|---|---|---|---|---|---|---|---|
| B1 | Sentry `clinicdesk-client` "Allowed Domains" was `*` | Sentry dashboard (CD-25 setup) | Should | fixed | Project owner | Dashboard; docs in CD-27 | Fixed by hand: now only `clinic-desk-sable.vercel.app` and `clinic-desk-b9eh.vercel.app`. `docs/monitoring.md` said "the Vercel domain" (one); it now names both and "never `*`", like `docs/deployment.md`. |
| B2 | Render production service was named `clinicdesk`, the docs say `clinicdesk-api-prod` | Render dashboard (CD-28 setup) | Could | fixed | Project owner | Dashboard; docs in CD-27 | Renamed by hand; the URL `https://clinicdesk-0g2v.onrender.com` did not change. No doc used the old name. `docs/deployment.md` now explains why the URL does not contain `api-prod`. |
| B3 | README "Tech choices": 7 of 9 rows said "Alternative considered: Not recorded" | `README.md` (CD-30) | Should | fixed | CD-27 | CD-27 | Every row now names real alternatives and the trade-off, linking [decision CD-18](../decisions/CD-18-attachment-storage.md) and the [security review](../security-review.md) where they record it. Written as considered alternatives, not as things that were tried. |
| B4 | README screenshots predate the SLA badges, attachments and the metrics page | `README.md` (CD-30) | Should | moved | Project owner | CD-31 | Checked: the screenshots are from 2026-11-25 (CD-36); SLA, attachments and metrics came later. The README caption already says so. New screenshots are planned with CD-31. |
| B5 | A startup error (for example a bad `MONGODB_URI`) never reaches Sentry | `server/src/server.js` | Should | moved | Project owner | CD-52 "Report startup errors to Sentry" | Checked: `initSentry` runs first, but `getStartupErrors` and a failed MongoDB connection only `console.error` and `process.exit(1)`; nothing calls `captureError`, so the error is only in the Render log. According to the project owner, Render then keeps the old instance running. Confirmed by the CD-26 drill: Sentry showed no event for the failed deploy ([post-mortem](../post-mortems/2026-11-29-bad-mongodb-uri.md)). Fix planned in CD-52. |
| B6 | `GET /health` answers ok even when the database is unreachable | `server/src/app.js` | Could | moved | Project owner | CD-53 "Readiness check and uptime monitor" | Checked: `/health` returns a body built once at startup and never touches MongoDB (liveness only, no readiness). In the CD-26 drill `/health` answered `ok` throughout, so it did not show the failed deploy: it answers from whichever instance is running and never checks the database ([post-mortem](../post-mortems/2026-11-29-bad-mongodb-uri.md)). Fix planned in CD-53. |
| B7 | Metrics: per-agent rows for users who left, and reopened tickets | `docs/metrics.md` (CD-23) | — (done) | closed | — | CD-23 | Verified: "Known limits" in `docs/metrics.md` covers reopened tickets (counted once, by their latest `resolvedAt`) and users who leave (a deactivated agent with no open tickets disappears; one who still holds open tickets is shown as inactive). |
| B8 | API docs deploy from `main` and can be ahead of production | `docs/deployment.md` (CD-29) | — (done) | closed | — | CD-29 | Verified: "API documentation" in `docs/deployment.md` says the page deploys from `main`, not `release`, so it can describe a change that is on staging but not yet in production. |
| N1 | A code comment pointed to the README "Security" section, which CD-30 moved | `server/src/routes/auth.js:19` | Could | fixed | CD-27 | CD-27 | Comment only, no behaviour change: it now points to `docs/deployment.md` "Server settings reference". |
| N2 | The temporary `DEBUG_CLIENT_IP` failed-login log is still in the code | `server/src/routes/auth.js`, `server/src/config.js`, `server/src/app.js` | Could | open | Project owner | New ticket (proposed) | It is off by default and logs no personal data, and the code says "remove once the Render setup is confirmed". Whether the setup was confirmed is not recorded. When it is: remove the flag, its startup check, its tests and its docs. |
| N3 | An audit entry for a deleted ticket would link to "Ticket not found" | `client/src/pages/AuditLogPage.jsx` (`Target`) | Could | closed | — | — | The link reads "Deleted ticket" when the ticket no longer exists. Not reachable today: the API has no route to delete a ticket. Revisit if one is added. |
| N4 | The deactivate confirmation says "They are signed out at once"; the sign-out happens on the user's next request | `client/src/users/UserControls.jsx:158` | Could | open | Project owner | New ticket (proposed) | The API refuses the user's token on the very next request and the client then logs them out (`docs/user-management.md`, "Effect on sessions"). A page that is already open is not updated until they act. Manual case AC-04 expects exactly this. Wording only. |
| N5 | The metrics column "Agent" also lists admins | `client/src/pages/MetricsPage.jsx:117` | Could | open | Project owner | New ticket (proposed) | `perAgent` has every active agent **and admin** (`docs/metrics.md`). A header such as "Agent or admin" would match. Cosmetic. |
| N6 | 4 client tests can go over Vitest's 5 s timeout on the first run after a fresh `npm ci` | `client/` test run | Should | open | Project owner | New ticket (proposed) | Seen locally before CD-27 (CD-29 and CD-30 work): on a cold run, `TicketsPage.filters` "reads filters, search and sort from the URL", `AuditLogPage` "shows an empty state", `AssignControl` "shows the error and keeps the assignee" and `MetricsPage` "stores the range in the URL" took 5.3–7.6 s; warm runs passed. Not seen in the CD-27 runs, and CI on `main` is green. CI also starts after `npm ci`, so it can fail there. A fix (for example a larger `testTimeout` or a faster first transform) changes the test setup, so it gets its own ticket. |
| N7 | The `/health-check` page's error has no **Try again** button | `client/src/pages/HealthCheckPage.jsx:31` | Could | open | Project owner | — | A diagnostic page used after a deploy; reloading the page retries. Every other error state has **Try again**. |

## Not bugs (checked, no row needed)

- The OpenAPI lint has 4 warnings (`info-license`, `no-server-example.com` ×2,
  `operation-4xx-response` on `/health`). They are deliberate and explained in
  [deployment](../deployment.md#api-documentation).
- The last-admin refusal (`LAST_ADMIN`) cannot be reached from the UI except by two admins
  acting at the same moment, because an admin's own row has no controls. That is the design
  in [user management](../user-management.md#safeguards); server tests cover the race.
  Manual case AD-04 checks both parts.
