# Retrospective: ClinicDesk v1.0.0 (CD-33)

- **Covers:** 2026-11-21 (first commit) to 2026-11-30 (release notes), for the
  [v1.0.0 release](release-notes/v1.0.0.md)
- **Written:** 2026-11-30, from the git history, the docs in this repository and the project
  owner's notes
- **Blameless:** this is about the process, the tools and the systems, not about people. Where
  something went wrong, the question is what let it through, not who did it.

## How the work was done

The project owner ran the project and made the decisions. An AI assistant (Claude, in a chat)
acted as mentor: it drafted the Trello tickets and their acceptance criteria, wrote the
Claude Code prompts and reviewed each pull request against its card. The owner approved,
merged and released. Claude Code implemented each ticket on its own branch. The owner set up
and operated all infrastructure (MongoDB Atlas staging and production, Render, Vercel, Sentry,
GitHub Pages, the `release` branch), released to production, ran the manual regression pass
and ran the incident drill.

## What went well

- **One ticket, one branch, one pull request.** 40 pull requests were merged into `main`, and
  every commit message starts with its ticket number, so each change in the
  [release notes](release-notes/v1.0.0.md) can be traced to a card.
- **CI as a required check from the first day.** The CI pipeline (CD-3) was the first merged
  pull request (#1, 2026-11-21). By the release the gate ran 1,059 server tests at 97.85%
  statement coverage and 284 client tests ([regression results](qa/regression-2026-11.md)).
- **Staging before production.** Every merge went to staging first; production only got a
  commit by fast-forwarding `release` (CD-28). `/health` shows the environment and the commit,
  so "what is running where" is one `curl`.
- **Change requests were handled as change requests.** CD-21 and CD-22 were each written down
  with the client's words, scope, out of scope, an estimate and what would move out first
  ([CD-21](change-requests/CD-21.md), [CD-22](change-requests/CD-22.md)). Both fitted in
  Sprint 2, and the metrics page (CD-23) that was ready to move out was built too.
- **Problems were caught and written down, not hidden.** The CSP outage, the rate-limit key
  behind Cloudflare, the flaky focus tests and the Sentry "Allowed Domains" setting all ended in
  a fix plus a test, a rule or a doc ([security review](security-review.md),
  [testing](testing.md#focus-management), [bug triage](qa/bug-triage.md) B1).
- **The incident drill worked as a drill.** The bad `MONGODB_URI` caused no user impact,
  startup validation named the problem, the saved value made the fix about 2 minutes, and the
  gaps it found became tickets (CD-52, CD-53)
  ([post-mortem](post-mortems/2026-11-29-bad-mongodb-uri.md)).
- **Scope was cut on purpose.** Multi-tenancy (CD-37) moved to v2 with its design written down
  ([architecture](architecture.md#how-multi-tenancy-would-fit-cd-37-planned)), and the demo
  video (CD-31) was dropped instead of rushed.

## What didn't

- **A guessed URL took the client down.** The first CSP (CD-24) listed the API at a guessed
  Render URL without the suffix Render adds, so every API call failed until a hotfix pull
  request (#25) the same day.
- **Sentry was done in code before it was done in the dashboard.** The integration (CD-25) is
  off until a DSN is set by hand, and the client project's "Allowed Domains" was `*` until the
  bug triage found it (B1). The drill then showed that startup errors never reach Sentry at all
  (B5, CD-52).
- **Two flaky focus tests broke CI** on the users page (pull request #35 and CD-47). They passed
  locally, often 40 times in a row, and failed on a busy CI runner. Before the CD-47 fix the
  loaded test loop failed 2 runs out of 40 ([testing](testing.md#checking-a-suspected-flake)).
- **The drill found a blind spot in monitoring.** `/health` is liveness only and answered `ok`
  the whole time; only the Render deploy log and email showed the failure. Production ran for
  about 9 minutes with a dashboard value it could not start with (B6, CD-53). Part 2 of the
  drill (a runtime 500 reaching Sentry) was not run.
- **The manual regression pass was short.** 10 of 10 steps passed, but that covered 14 of the
  38 scripted cases; 1 was partly run and 23 were not run. The staging and production commits
  were not recorded for the pass ([regression results](qa/regression-2026-11.md)).
- **Configuration changes took several pull requests.** Turning email on for staging took three
  merged pull requests (#28, #29, #30), and one of them is titled with the wrong ticket number
  ("CD-24 configure mailtrap" on a CD-21 branch).
- **Some loops were left open.** Both change-request records still end with "record the
  client's answer here"; the temporary `DEBUG_CLIENT_IP` log is still in the code (N2); the
  README screenshots are out of date (B4) now that CD-31 is dropped.
- **The schedule did not match the plan.** The work was planned as six weeks and done in ten
  calendar days, with up to 36 commits on one day (2026-11-29: the release, the drill, the bug
  triage and the API docs). That pace is part of why the manual pass was short.

## Start

1. **Copy every URL, origin and host from the dashboard, never guess it, and pin it in a
   test.** The CSP outage in CD-24 came from one guessed value; the hotfix (#25) also tightened
   the `connect-src` test so that it pins the exact list.
2. **Prove monitoring end to end per environment before calling it done:** trigger the test
   error on staging and production and see it arrive in Sentry, and check the dashboard
   settings (Allowed Domains, alerts). Sentry was finished in code first, B1 was found later,
   and B5 only in the drill.
3. **Add a readiness check and an uptime monitor (CD-53) and report startup errors to Sentry
   (CD-52)**, then repeat the drill, including Part 2 (a runtime 500), first on staging. The
   drill showed that nothing but the Render email would have told anyone.
4. **Run the full manual test script before a release and record the commit it ran
   against.** The v1 pass covered 14 of 38 cases and did not record the staging or production
   commit.
5. **Run a suspected flaky test in a loop under load before merging,** as described in
   [testing](testing.md#checking-a-suspected-flake). Both focus flakes passed locally and only
   showed on a busy CI runner.
6. **Close every change request in writing,** with the client's answer recorded in the
   change-request file before the work is called done (CD-21 and CD-22 are still open on this
   point).

## Stop

1. **Stop treating "the code is merged" as "the feature is live".** Sentry (CD-25) and email
   (CD-21) both needed dashboard settings after the merge; the ticket is only done when the
   setting is checked in each environment.
2. **Stop leaving temporary code without an owner and a date.** The `DEBUG_CLIENT_IP` log from
   CD-24 says "remove once the Render setup is confirmed", and nobody recorded that it was
   (N2, CD-51).
3. **Stop fixing configuration with a chain of small pull requests.** Email for staging took
   #28, #29 and #30. Test the setting on staging first, then make one pull request with the
   right ticket number in its title.
4. **Stop compressing the release, the drill, the triage and the docs into one day.** On
   2026-11-29 all of them landed together, and the manual pass was the part that got cut.
5. **Stop trusting a green local run as proof that a test is stable.** One green run proves
   little; the CD-47 race only showed with four runs in parallel.

## Continue

1. **One ticket, one branch, one pull request, reviewed against the card** before the merge,
   with CI as a required check.
2. **Staging first, then a fast-forward of `release`,** with `/health` showing the environment
   and commit, and the written rollback in [deployment](deployment.md).
3. **Blameless post-mortems with action items as tickets,** like the
   [drill post-mortem](post-mortems/2026-11-29-bad-mongodb-uri.md) that produced CD-52 and
   CD-53.
4. **Writing change requests down** with scope, out of scope, an estimate and what moves out,
   as for CD-21 and CD-22.
5. **The AI-assisted workflow, with its safeguards.** The mentor drafted the tickets, the
   acceptance criteria and the prompts and reviewed each pull request against its card; Claude
   Code implemented; the owner decided, approved, merged and released. What keeps it safe:
   - acceptance criteria that can be checked against the diff, not just "implement X";
   - a human merge and release: Claude Code never merged, released or changed a dashboard;
   - rules such as "never guess a URL" and "never invent a number or a result" written into
     the tickets and prompts, because the CSP outage shows what a plausible guess costs;
   - CI, tests and the docs as the source of truth, so a review checks facts, not claims;
   - the AI involvement is visible in the history (`Co-Authored-By` trailers) and in the
     [case study](case-study.md).
6. **Recording known problems in the [bug triage](qa/bug-triage.md)** with a priority and a
   ticket, so the release notes can list known issues honestly.

## Numbers

| Number | What | Source |
|---|---|---|
| 2026-11-21 to 2026-11-29 | first commit to the production release `4455f0c` | `git log main` |
| 40 | merged pull requests on `main` (#1 and #4 to #42) as of 2026-11-30 | `git log main --merges --grep='Merge pull request'` |
| 34 | ticket numbers in those pull requests | the same merge commits |
| 163 | commits on `main` (119 without merges) at `35e3848` | `git rev-list --count main`, `--no-merges` |
| 100 | of the 119 non-merge commits with a `Co-Authored-By: Claude` trailer; 2 with a Copilot trailer | `git log main --no-merges --format=%B` |
| 36 | commits on the busiest day, 2026-11-29 | `git log main --date=short` |
| 53 | tickets on the Trello board, CD-1 to CD-53; 37 done in v1, 1 dropped (CD-31), 15 on the roadmap | the Trello board |
| 1,059 | server tests in 26 suites | [regression results](qa/regression-2026-11.md) |
| 284 | client tests in 28 files | [regression results](qa/regression-2026-11.md) |
| 97.85% | server statement coverage (threshold 80%) | [regression results](qa/regression-2026-11.md) |
| 10/10 | manual steps passed, covering 14 of 38 cases (1 partly, 23 not run) | [regression results](qa/regression-2026-11.md) |
| 15 | rows in the bug triage: 0 Must, 5 Should, 8 Could, 2 closed | [regression results](qa/regression-2026-11.md#bug-triage-summary) |
| 2 | CI failures from flaky focus tests (pull request #35, CD-47) | [testing](testing.md#focus-management) |
| ~2 min / ~9 min | drill: time to fix after restoring the value / hidden risk | [post-mortem](post-mortems/2026-11-29-bad-mongodb-uri.md) |

## Thanks / tools used

The tools that made a one-person mini company possible:

- **Planning and review:** Trello (the board and the cards), Claude in a chat as mentor
- **Implementation:** Claude Code, plus GitHub Copilot on the first day
- **Code:** MongoDB and Mongoose, Express, React and Vite, zod, helmet, express-rate-limit,
  multer, Nodemailer
- **Quality:** GitHub Actions, Jest, Supertest, mongodb-memory-server, Vitest, Testing
  Library, ESLint, Prettier, Redocly
- **Hosting and operations:** MongoDB Atlas, Render, Vercel, GitHub Pages, Sentry, Mailtrap
