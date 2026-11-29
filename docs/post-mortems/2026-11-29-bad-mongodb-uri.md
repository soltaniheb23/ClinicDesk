# Post-mortem: bad `MONGODB_URI` on production (incident drill, 2026-11-29)

- **Type:** planned incident drill (CD-26), not a real outage
- **Environment:** production only: Render service `clinicdesk-api-prod`
  (<https://clinicdesk-0g2v.onrender.com>), client <https://clinic-desk-b9eh.vercel.app>.
  Staging was not touched. No real users exist on production.
- **Written by:** CD-26, from the project owner's notes. Blameless: this describes systems
  and steps, not people.

## Summary

To practise detecting and fixing an incident, one letter of the database password in
`MONGODB_URI` on `clinicdesk-api-prod` was changed and the service was redeployed. The new
instance could not authenticate to MongoDB and stopped at startup. Render's zero-downtime
deploy kept the previous instance serving, so users saw nothing. Render's deploy log and
email showed the failure; Sentry and `GET /health` did not. Restoring the correct value and
redeploying fixed it about 2 minutes after saving.

## Severity and duration

- **Severity: low** (see the [scale](README.md#severity)). There was no user impact: the
  running instance kept serving, and login and opening a ticket worked during the drill.
- **Hidden risk: about 9 minutes**, from the change at ~22:54 to the fixed deploy at 23:03:11
  (CET). During that time the configuration in the Render dashboard no longer matched the
  running instance. Any restart, crash or new deploy in that window would have started an
  instance with the wrong password, and production would have been down.

## What happened

The drill simulated a bad environment variable. The correct `MONGODB_URI` was saved
privately first. Then one letter of the password in it was changed on
`clinicdesk-api-prod`, followed by **Save, rebuild and deploy** in the Render dashboard.

On startup, `server/src/server.js` checks the environment (`getStartupErrors`, line 15),
then connects to MongoDB (lines 29–35). The connection failed with an authentication error,
the server logged `Startup error: could not connect to MongoDB (bad auth : authentication
failed)` and called `process.exit(1)`. The HTTP server only starts listening after a
successful connection (line 37), so the new instance never answered. Render reported the
deploy as failed and kept the previous instance running.

The previous instance had connected with the correct value when it started, so it kept
working. `GET /health` on it still answered `ok`, and the production client worked normally.
The correct value was restored and redeployed, and the new deploy went live at 23:03:11.

## Timeline

All times are Europe/Berlin (CET, UTC+1) on 2026-11-29. Times marked ~ are approximate, from
the project owner's notes.

| Time | Event |
|---|---|
| ~22:54 | `MONGODB_URI` changed on `clinicdesk-api-prod` (one letter of the password); **Save, rebuild and deploy** started |
| 22:55:18 | Render log: `Startup error: could not connect to MongoDB (bad auth : authentication failed)` |
| 22:56 | `GET /health` on production: `{"status":"ok","environment":"production","release":"e635273"}`. The previous instance was still serving. |
| 22:58 | Production client checked: login and opening a ticket worked. Sentry (`clinicdesk-api`, environment `production`) had no new event. Render sent an email about the failed deploy. |
| ~23:01 | Correct `MONGODB_URI` restored; **Save, rebuild and deploy** |
| 23:03:11 | Deploy live again |
| 23:13 | `GET /health` checked again: `{"status":"ok","environment":"production","release":"e635273"}` |

## Detection

| Signal | Noticed it? | Why |
|---|---|---|
| Render deploy log | **Yes**, at 22:55:18 | The startup error is written to the log by `console.error` (`server/src/server.js:33`). |
| Render email | **Yes**, by 22:58 | Render sent an email about the failed deploy. |
| Sentry | **No** | The connection error is caught in `server.js` (lines 32–35), logged and followed by `process.exit(1)`. Nothing calls `captureError`, and a caught error is not an uncaught exception, so the SDK's default handlers never see it. Sentry only gets the 500 branch of the error handler and uncaught exceptions or unhandled rejections (`server/src/monitoring/sentry.js`, lines 7–9). Bug triage B5. |
| `GET /health` | **No** | `/health` is liveness only: its answer is built once at startup from the environment (`healthBody`, `server/src/app.js` lines 50–56, served at 112–114) and never touches MongoDB. It answered from the old instance, which was healthy. Even on a running instance it would not show a database problem. Bug triage B6. |
| The production client | **No** (by design) | Users were served by the old instance, so the client worked. |

Time to detect: about one minute from the start of the deploy (~22:54) to the log line
(22:55:18), but only for someone watching the Render dashboard or reading the email.

## Impact

- **Users:** none. Render never sent traffic to the failing instance. Login and opening a
  ticket worked at 22:58. (There are no real users on production.)
- **Data:** none. The failing instance never connected to the database.
- **Risk:** for about 9 minutes production depended on one running instance whose
  configuration no longer matched the dashboard. A restart, a crash or another deploy in that
  window would have caused real downtime.

## Root cause

A wrong value in a secret environment variable (`MONGODB_URI`), and nothing checked the new
value before the deploy.

The 5 whys, in short:

1. **Why did the deploy fail?** The new instance could not authenticate to MongoDB and exited
   at startup (`server/src/server.js`, lines 29–35).
2. **Why could it not authenticate?** The password in `MONGODB_URI` was wrong (changed on
   purpose for the drill).
3. **Why did a wrong value reach a deploy?** **Save, rebuild and deploy** deploys whatever is
   saved. The startup checks only test that `MONGODB_URI` is set (`server/src/config.js`,
   line 176), not that it works; nothing tests a secret before it is used.
4. **Why did monitoring not raise it?** Startup errors are only logged; the process exits
   before anything is sent to Sentry (B5).
5. **Why could the mismatch have stayed hidden?** The old instance kept answering `/health`
   with `ok`, because `/health` does not check the database (B6). Only the Render deploy
   status and its email showed that production now had a configuration it could not start
   with.

## Fix

The correct `MONGODB_URI` (saved privately before the drill) was put back at ~23:01, with
**Save, rebuild and deploy**. The deploy was live at 23:03:11, about 2 minutes later.
`GET /health` at 23:13 answered `ok` for environment `production`, release `e635273`.

## What went well

- **Zero-downtime deploy.** Render kept the previous instance serving and never routed
  traffic to the failing one, so there was no user impact.
- **Startup validation fails early and clearly.** The server exits at startup with a message
  that names the problem (`could not connect to MongoDB (bad auth : authentication failed)`)
  instead of starting and failing on every request.
- **The correct value was saved first**, so the fix was a paste, not a search.
- **The fix was fast:** about 2 minutes from saving the correct value to the deploy being
  live.

## What went wrong and gaps

- **Sentry is blind to startup errors** (B5): the error monitoring did not notice the failed
  deploy at all.
- **`/health` is liveness only** (B6): it answered `ok` throughout and would not show a
  database problem on a running instance either.
- **A hidden configuration mismatch** lasted about 9 minutes. The service looked healthy, but
  the next restart, crash or deploy would have turned it into downtime.
- **No check of a secret before the deploy:** a wrong value is only found when an instance
  tries to start with it.

## Prevention and action items

| Item | Ticket | Priority | Owner | Status |
|---|---|---|---|---|
| Report startup errors to Sentry (B5) | CD-52 "Report startup errors to Sentry" | Should | Project owner | open |
| Add a readiness check and an uptime monitor (B6) | CD-53 "Readiness check and uptime monitor" | Could | Project owner | open |
| Release checklist and rollback: after changing an environment variable or secret, watch the deploy until **Live** and check the logs and `/health` | CD-26 (this PR): [deployment](../deployment.md#release-checklist) | Should | Project owner | done |

## Not done

**Part 2 of the planned drill was not run**, by decision of the project owner. The plan was to
make the production database user read-only so that writes fail while the API is running.

What it would have tested: a database error during a request reaches the error handler in
`server/src/app.js`, which answers `500 INTERNAL_ERROR` and calls `captureError`, so Sentry
(`clinicdesk-api`, environment `production`) should show an event. That would have
checked the part of the monitoring that this drill could not reach. It has not been verified
by a drill; it is covered only by an automated test with a mocked Sentry SDK
(`server/tests/monitoring.test.js`, "reports a 500 and keeps the uniform error answer").

## Lessons for the next drill

- Run Part 2 (a runtime 500) to check the Sentry path end to end, preferably first on
  staging.
- Write down every time with seconds as it happens, from one clock, so the timeline needs no
  approximate entries.
- Decide in advance where the signal should appear (Render email, Sentry, an uptime monitor)
  and check each one, so the detection table is filled from observation.
- Repeat this drill after CD-52 and CD-53 are done: Sentry should then report the startup
  error, and the readiness check should show the database state.
