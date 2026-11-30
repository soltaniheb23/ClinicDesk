---
title: "ClinicDesk: a helpdesk for a small clinic, built as a simulated mini company"
description: "Case study: how I ran and shipped a MERN helpdesk with staging and production, two client change requests, a security review, an incident drill and 1,343 automated tests, with an AI mentor and Claude Code as the implementer."
---

# ClinicDesk: a helpdesk for a small clinic, built as a simulated mini company

*Iheb Soltani, Hamburg · Case study, November 2026*

## TL;DR

ClinicDesk is a helpdesk for a small clinic: staff report IT, facility and account problems
as tickets, and agents work them through a status workflow with SLA timers, internal notes
and an audit log. I ran it as a simulated mini company with sprints, a Trello board, pull
requests, CI, two client change requests, a production release and an incident drill. I ran
the project, made the decisions, approved and merged every pull request and released to
production. An AI mentor (Claude, in a chat) drafted the tickets and reviewed the pull
requests, and Claude Code, an AI coding assistant, implemented each ticket on its own branch.
Version 1 is live at <https://clinic-desk-b9eh.vercel.app> (API docs:
<https://soltaniheb23.github.io/ClinicDesk/>). It has 1,059 server tests and 284 client tests,
and 40 merged pull requests as of 30 November 2026.

## The problem

From the brief in the [README](../README.md): clinic staff sent support requests by phone and
email, and requests got lost. ClinicDesk gives them one place to create, track and resolve
tickets.

That turned into three roles. **Customers** (clinic staff with a problem) create tickets,
attach screenshots and follow the replies. **Agents** work all tickets, claim them, move them
through the workflow and write internal notes. **Admins** also manage users, read the audit
log and see team metrics. Because this is a clinic, privacy mattered from the start: customers
never see internal notes or SLA data, attachments are never public, and error reports to
Sentry are scrubbed of ticket text and personal data.

## My role and how I worked

I ran the project and made the decisions. Two AI tools did much of the writing: an AI
assistant (Claude, in a chat) acted as my mentor, and Claude Code was the implementer.

**What I did myself:**

- ran the project and made the decisions: GridFS for attachments, separate staging and
  production environments, moving multi-tenancy (CD-37) to v2, the scope of each change
  request, and dropping the demo video (CD-31);
- approved and merged every pull request;
- set up and operated all infrastructure: MongoDB Atlas for staging and production, Render,
  Vercel, Sentry, GitHub Pages and the `release` branch, including every dashboard setting;
- released to production;
- ran the manual regression pass and the incident drill.

**What the AI mentor did:** it drafted the Trello tickets and their acceptance criteria, wrote
the Claude Code prompt for each ticket, and reviewed each pull request against its card before
I approved it.

**What Claude Code did:** for each ticket, it read the card and the existing code, created
the branch, wrote the code, the tests and the docs, ran lint, tests and the build, committed
in small steps and wrote the pull request description. It never merged anything.

The git history shows this openly. As of 30 November 2026, all 163 commits on `main` are under
my name; 100 of the 119 non-merge commits carry a `Co-Authored-By: Claude` trailer, and two
commits from the first day carry a `Co-authored-by: Copilot` trailer.

I think this is a real way of working, not a shortcut. The hard parts of a project like this
are deciding what to build, writing acceptance criteria that can be checked, saying no to
scope, and catching what is wrong in a pull request before it reaches users. The AI mentor
helped with the drafting and the review; the decisions, the approval and everything that
touched a real environment stayed with me. The incidents below are proof that the review mattered: an AI implementer, like any
developer, ships what the ticket and the reviewer let through.

## The process

The project was planned as a six-week mini company: Sprint 0 (foundation), Sprint 1,
Sprint 2 and a Release Week. On the calendar the git history runs from **21 November 2026**
(first commit) to **29 November 2026** (release `4455f0c`), so the planned sprints were worked
through much faster than planned.

The rules were the same for every change ([CONTRIBUTING](../CONTRIBUTING.md)):

- **One ticket, one branch, one pull request**, named after the card
  (`feature/CD-21-email-notifications`) and using the PR template.
- **CI as a required check.** `main` is protected; GitHub Actions runs the server lint, the
  OpenAPI lint and the tests with an 80% coverage threshold, and the client lint, tests and
  build. Both job names are required status checks.
- **Review against the card.** The AI mentor checked each acceptance criterion against the
  diff and the PR description; I approved and merged.
- **Staging, then release, then production.** A merge to `main` deploys staging. Once a
  commit is tested there, the `release` branch is fast-forwarded to it, and that deploys
  production ([deployment](deployment.md)). Nobody commits to `release`.

## Key decisions

**1. MongoDB with Mongoose.** *Why:* the project is a MERN stack, and Mongoose schemas hold the
enums and validators; `populate` builds the `{ id, name }` user references the API returns.
*Alternative:* PostgreSQL with Prisma. *Trade-off:* a relational schema with foreign keys
would guard the links between users, tickets and comments in the database itself; with
MongoDB that discipline lives in the code and the tests.

**2. GridFS for attachments** ([decision record](decisions/CD-18-attachment-storage.md)).
*Why:* it was already there, it survives deploys, and files are only reachable through the
API's access check. *Alternatives:* Render's disk (deleted on every deploy) or a public bucket
(a public URL skips the ticket access check). *Trade-off:* files use the free cluster's
storage quota, and downloads go through the API process.

**3. The session token in `sessionStorage`, with an httpOnly cookie on the roadmap.** *Why:* it
survives a page refresh but is cleared when the tab closes, which matters on shared clinic
computers. *Alternatives:* `localStorage` (keeps the token on disk) or an httpOnly cookie.
*Trade-off:* any script on the page can read the token; a strict CSP makes that much harder,
and the cookie is planned as CD-41 ([security review](security-review.md), T4).

**4. Separate staging and production with a release branch** (CD-28). *Why:* every merge goes
to staging first, and production only gets a commit that was tested there. Each environment
has its own Render service, Vercel project, Atlas project and secrets. *Alternative:* one
environment that deploys every merge. *Trade-off:* two of everything to configure, and a
written release checklist and rollback per layer.

**5. SLA due dates as a snapshot at creation** ([SLA](sla.md)). *Why:* when a ticket is created,
its first-response and resolution due dates are stored for its priority at that moment, so a
later policy change never moves an existing deadline. *Alternative:* computing due dates from
the current policy on every read. *Trade-off:* tickets created before the SLA feature have no
SLA and are not backfilled.

**6. Compare-and-swap updates and the last-admin rule.** *Why:* a status change, an assignment
or a user change is one guarded update whose filter includes the value it was checked
against. If someone changed it in the meantime, nothing is written and the answer is a `409`.
The last-admin rule goes one step further: if two admins demote each other at the same moment,
each request checks after its own write and undoes it when no active admin is left
([user management](user-management.md#safeguards)). *Alternative:* read, check, write without a
guard. *Trade-off:* more careful code and real concurrent tests, but no silent overwrites.

**7. Multi-tenancy moved to v2.** *Why:* clinic isolation (CD-37) touches the data model, the
token, registration and every query, and v1 serves one clinic. *Alternative:* building it into
v1. *Trade-off:* v1 shipped on time, but adding a clinic to every record later is a migration.
The chosen design is written down: a shared database, a clinic reference on every record, and
one central place that adds the clinic to every query ([architecture](architecture.md)).

## Handling the change requests

Two client requests arrived during Sprint 2, each recorded with the client's words, the scope,
the estimate and what would move out ([CD-21](change-requests/CD-21.md),
[CD-22](change-requests/CD-22.md)).

**CD-21, email notifications.** The client wrote: "We now need emails on new tickets and
replies." In scope: an email to active agents and admins on a new ticket, and on a public
reply to the other side; internal notes never send email; sending is best effort, so a mail
failure never changes the API's answer; off by default. Out of scope: email on assignment and
status changes, opt-out, retries and a queue. It was estimated at 5 points and added to
Sprint 2.

**CD-22, SLA timer.** The client wrote: "We need to see which tickets are about to miss their
response time, before customers complain." In scope: targets per priority in one tested place
in the code, due dates stored at creation, an SLA state (On track, Due soon, Breached, Met) and
a filter for agents and admins, and no SLA data for customers. Decisions for this change:
calendar hours instead of business hours, new tickets only, no pause on "waiting", and no
email on breach. Another 5 points on Sprint 2.

For both, the plan was that the metrics page (CD-23, a "Could" item) would move out first if
Sprint 2 ran short. In the end it was built and merged as well. One thing I did not finish:
both records end with "tell the client and record their answer here", and that answer is not
recorded in the repository.

## Incidents and what they taught

**The guessed API URL in the CSP (CD-24).** *What happened:* the first Content Security Policy
for the client listed the API at a guessed URL, without the suffix Render adds to the service
name. *Found:* every API call failed with "Could not reach the ClinicDesk API". *Fix:* a hotfix
pull request with the real URL, merged the same day. *Prevention:* a test pins the exact
`connect-src` value and fails on any extra host or wildcard, and the later deployment tickets
repeat the rule "never guess a URL" ([security review](security-review.md)).

**The rate-limit client key behind Cloudflare (CD-24).** *What happened:* on Render, requests
pass through Cloudflare and a load balancer, and a client's own `X-Forwarded-For` value stays
in the header. *Found:* a test after the first deployment: 14 wrong logins, each with a
different `X-Forwarded-For`, all got `401` and never `429`. The login limit never triggered.
*Fix:* the limiters now key on Cloudflare's `CF-Connecting-IP`, which Cloudflare overwrites,
behind a flag that is off by default. *Prevention:* tests for the key, a startup check for the
flag, and a written warning never to turn it on for a host that is not behind Cloudflare.

**Flaky focus tests (PR #35 and CD-47).** *What happened:* focus checks on the users page
failed only now and then, which caused two CI failures. *Found:* in CI, mostly on a busy
runner; a fast local machine could pass the same test 40 times in a row. *Fix:* moving focus in a
layout effect instead of a passive effect, because after an `await` a passive effect runs in a
later task and focus is briefly lost. *Prevention:* a written rule and a loop that runs a test
file 40 times in random order, four at a time, to check a suspected flake
([testing](testing.md#focus-management)).

**Sentry: the code was ready before the dashboard.** *What happened:* the Sentry integration
(CD-25) is off until a DSN is set in the hosting dashboards, so the code alone reports
nothing, and the Sentry project settings are made by hand. *Found:* the client project's
"Allowed Domains" setting was `*`; it is recorded as B1 in the bug triage (CD-27). *Fix:* set to the
two Vercel domains by hand. *Prevention:* the setup steps in [monitoring](monitoring.md) now
cover both environments and name the exact values.

**The incident drill (CD-26).** *What happened:* on purpose, I changed one letter of the
database password in `MONGODB_URI` on production and redeployed. *Found:* the new instance
stopped at startup; Render's deploy log and email showed it, but Sentry did not (startup
errors are only logged), and `/health` kept answering `ok` from the old instance. *Fix:* put
the saved value back and redeploy, about 2 minutes. There was no user impact, but about 9
minutes of hidden risk: any restart in that window would have taken production down.
*Prevention:* a release-checklist step for secret changes, and two tickets: report startup
errors to Sentry (CD-52) and add a readiness check and uptime monitor (CD-53)
([post-mortem](post-mortems/2026-11-29-bad-mongodb-uri.md)).

## Quality in numbers

| Number | What |
|---|---|
| 1,059 | server tests in 26 suites (Jest, Supertest, in-memory MongoDB) |
| 284 | client tests in 28 files (Vitest, Testing Library) |
| 97.85% | server statement coverage (threshold 80%) |
| 23 | API operations in the OpenAPI contract, checked against the real routes by a test |
| 40 | merged pull requests on `main` as of 30 November 2026, covering 34 ticket numbers |
| 163 | commits on `main` as of 30 November 2026 (119 without merges) |
| 53 | tickets on the Trello board, CD-1 to CD-53 |
| 10/10 | steps of the manual regression pass that passed (14 of the 38 scripted cases) |
| 15 | rows in the bug triage, none of them "Must" |

The manual pass was a short one: 23 of the 38 scripted cases were not run
([regression results](qa/regression-2026-11.md)).

## What I would do differently

1. **Write the CSP from the real URL.** The CD-24 outage came from one guessed value. Since
   then the rule is: copy every URL from the dashboard, and pin it in a test.
2. **Set up monitoring end to end on day one.** The Sentry settings in the dashboard were
   checked later than the code, and the drill showed that startup errors never reach Sentry. Next time I would
   trigger a test error in each environment and check it arrives before calling monitoring done.
3. **Build a readiness check from the start.** `/health` only says the process is alive. A
   check that includes the database, plus an uptime monitor, would have shown the drill's
   problem without anyone reading a log.
4. **Run the full manual test script before the release,** not a short pass. 23 of the 38 cases
   are still open.
5. **Decide on multi-tenancy before the data model.** Adding a clinic to every record now is a
   migration; at the start it would have been a field.
6. **Close the loop on change requests.** Both records still say "record the client's answer
   here". A scope change is only finished when the client has agreed to it in writing.

## What's next

The v2 roadmap is planned, not built ([README](../README.md#roadmap-v2)). First comes
**CD-37, multi-tenancy**, with the design above. Then the security tickets: password change
and reset (CD-38), per-account login throttling (CD-40), the httpOnly session cookie (CD-41),
MFA for admins (CD-44) and audit log retention (CD-45); and the operations tickets: a shared
rate-limit store (CD-39), dependency checks (CD-42), pinned GitHub Actions (CD-43), client
source maps (CD-48) and an email retry queue (CD-49). The drill added CD-52 and CD-53.

## Links

- Live demo: <https://clinic-desk-b9eh.vercel.app>
- API docs: <https://soltaniheb23.github.io/ClinicDesk/>
- Repository: <https://github.com/soltaniheb23/ClinicDesk>
- Architecture: [architecture.md](architecture.md) · Deployment: [deployment.md](deployment.md)
- This case study: <https://soltaniheb23.github.io/ClinicDesk/case-study/>

---

## Cross-posting

*A note for the author, not part of the article.* This file is the source. To publish it on
dev.to or Hashnode, paste the Markdown from the title down to "Links", and set the canonical
URL to <https://soltaniheb23.github.io/ClinicDesk/case-study/> (dev.to: `canonical_url` in the
front matter; Hashnode: "Are you republishing?" in the article settings). Replace relative
links with the GitHub links from the published page. Make every later change here first, then
copy it again, so the copies never drift apart.
