# Regression pass, November 2026 (CD-27)

Results of the CD-27 regression pass. The automated part was run on the branch
`feature/CD-27-bug-triage-regression` on 2026-11-29; its code is the same as `main` at
`0035862` except one comment line (N1 in [the bug triage](bug-triage.md)). The manual part
is still open and is filled in by the project owner.

## Automated results

Run locally with Node.js v24.21.0 (CI uses Node 26), each command after a fresh `npm ci`.
Every check was run twice, before and after the CD-27 changes, with the same results.

| Check | Command | Result |
|---|---|---|
| Server lint | `cd server && npm run lint` | pass, 0 problems |
| Server tests | `cd server && npm run test:coverage` | pass: **1,059 tests** in **26 suites**, 0 failed |
| Server coverage | same run (threshold 80% for each) | statements **97.85%** (1230/1257), branches **93.36%** (647/693), functions **96.84%** (215/222), lines **98.2%** (1094/1114) |
| OpenAPI lint | `npx --yes @redocly/cli@2.84.0 lint` (repository root, as in CI) | pass: valid, **0 errors**, **4 warnings** (`no-server-example.com` ×2, `info-license`, `operation-4xx-response`), all deliberate ([deployment](../deployment.md#api-documentation)) |
| Client lint | `cd client && npm run lint` | pass, 0 problems |
| Client tests | `cd client && npm test` | pass: **284 tests** in **28 files**, 0 failed |
| Client build | `cd client && npm run build` | pass: `index-*.js` 427.58 kB (133.49 kB gzip), `index-*.css` 28.61 kB (5.08 kB gzip) |

Known risk: 4 client tests can time out on a cold first run (N6 in
[the bug triage](bug-triage.md)). It did not happen in these runs.

## Bug triage summary

15 rows in [the bug triage](bug-triage.md): **0 Must**, 5 Should, 8 Could, 2 done items
verified and closed. Fixed in CD-27: B3, N1 and the B1/B2 wording in the docs (B1 and B2
themselves were fixed by hand in the dashboards). Moved: B4 (CD-31), B5 and B6 (CD-26). Open:
N2, N4, N5, N6, N7.

## Manual run (to be filled in by the user)

Follow [the manual test script](manual-test-script.md). Staging for everything except the
production smoke test; made-up test data only. Tick a case when it passes; for a failure,
write the case ID and what happened under "Failures", and add a row to
[the bug triage](bug-triage.md).

- Tester:
- Date:
- Staging commit (`/health` release):
- Production commit (`/health` release):


### Customer

- [ ] C-01 Register a new customer
- [ ] C-02 Log out and log in, wrong password
- [ ] C-03 Create a ticket: validation errors
- [ ] C-04 Create a ticket
- [ ] C-05 Attach a PNG and a PDF
- [ ] C-06 A renamed .txt file is refused
- [ ] C-07 A file over 2 MB is refused
- [ ] C-08 Search and filter own tickets
- [ ] C-09 Comment, and never see internal notes
- [ ] C-10 Close own resolved ticket
- [ ] C-11 Email to the customer on a staff reply (Mailtrap)

### Agent

- [ ] AG-01 Ticket list: search, filters, sorting, pagination
- [ ] AG-02 SLA badges and the SLA filter
- [ ] AG-03 Ticket detail
- [ ] AG-04 Assign to me and unassign
- [ ] AG-05 Status workflow
- [ ] AG-06 A forbidden transition is refused
- [ ] AG-07 Internal note and public reply
- [ ] AG-08 Emails to staff (Mailtrap)

### Admin

- [ ] AD-01 Create a user
- [ ] AD-02 Change a role
- [ ] AD-03 Deactivate and reactivate
- [ ] AD-04 Self-protection and the last-admin rule
- [ ] AD-05 Assign a ticket to another agent
- [ ] AD-06 Audit log entries
- [ ] AD-07 Metrics page and ranges
- [ ] AD-08 Delete any attachment

### Access control

- [ ] AC-01 A customer cannot open admin pages
- [ ] AC-02 A customer cannot open another customer's ticket
- [ ] AC-03 An agent cannot open admin pages
- [ ] AC-04 A deactivated user is signed out
- [ ] AC-05 Logged-out access

### Responsive

- [ ] R-01 Ticket list at 360 px
- [ ] R-02 Ticket detail and forms at 360 px
- [ ] R-03 200% zoom

### Production smoke test

- [ ] P-01 Health shows production and the release
- [ ] P-02 Login and ticket list on production
- [ ] P-03 No new Sentry issues

### Failures

| Case ID | What happened | Triage row |
|---|---|---|
| | | |

### Sign-off

- [ ] Every case above is ticked or has a row under "Failures".
- [ ] No open Must item in [the bug triage](bug-triage.md).
