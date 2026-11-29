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
themselves were fixed by hand in the dashboards). Moved: B4 (CD-31); B5 and B6 to CD-26, which handed them on to CD-52 and CD-53 after the
incident drill ([post-mortem](../post-mortems/2026-11-29-bad-mongodb-uri.md)). Open:
N2, N4, N5, N6, N7.

## Manual run

A short pass of 10 steps, run by the project owner on 2026-11-29. Each step covers one or more
cases from [the manual test script](manual-test-script.md). Cases that were not part of this
pass are marked "not run in this pass"; none of them is counted as passed.

- **Tester:** project owner
- **Date:** 2026-11-29
- **Environment:** staging, plus the production smoke test (P-01, P-02)
- **Result:** **10/10 steps passed, no failures**
- Staging and production commits (`/health` release): not recorded for this pass

| Step | What was done | Cases | Result |
|---|---|---|---|
| 1 | Register, log out, log in | C-01, C-02 | pass |
| 2 | Create a ticket | C-04 | pass |
| 3 | Upload a PNG; a renamed `.txt` is refused | C-05 (PNG part only), C-06 | pass |
| 4 | The customer comments and does not see the agent's internal note | C-09, AG-07 | pass |
| 5 | The agent assigns the ticket to themselves | AG-04 | pass |
| 6 | Status open → in progress → resolved | AG-05 | pass |
| 7 | An admin deactivates and reactivates a user | AD-03 | pass |
| 8 | The audit log and the metrics page show those actions | AD-06, AD-07 | pass |
| 9 | A customer opens `/admin/users` and is sent away | AC-01 | pass |
| 10 | Production: `/health`, login, ticket list | P-01, P-02 | pass |

### Cases

`[x]` passed in this pass. `[ ]` not run in this pass (or only partly run).


#### Customer

- [x] C-01 Register a new customer: pass (step 1)
- [x] C-02 Log out and log in, wrong password: pass (step 1)
- [ ] C-03 Create a ticket: validation errors: not run in this pass
- [x] C-04 Create a ticket: pass (step 2)
- [ ] C-05 Attach a PNG and a PDF: partly run; the PNG upload passed (step 3), the PDF upload was not run in this pass
- [x] C-06 A renamed .txt file is refused: pass (step 3)
- [ ] C-07 A file over 2 MB is refused: not run in this pass
- [ ] C-08 Search and filter own tickets: not run in this pass
- [x] C-09 Comment, and never see internal notes: pass (step 4)
- [ ] C-10 Close own resolved ticket: not run in this pass
- [ ] C-11 Email to the customer on a staff reply (Mailtrap): not run in this pass

#### Agent

- [ ] AG-01 Ticket list: search, filters, sorting, pagination: not run in this pass
- [ ] AG-02 SLA badges and the SLA filter: not run in this pass
- [ ] AG-03 Ticket detail: not run in this pass
- [x] AG-04 Assign to me and unassign: pass (step 5)
- [x] AG-05 Status workflow: pass (step 6)
- [ ] AG-06 A forbidden transition is refused: not run in this pass
- [x] AG-07 Internal note and public reply: pass (step 4)
- [ ] AG-08 Emails to staff (Mailtrap): not run in this pass

#### Admin

- [ ] AD-01 Create a user: not run in this pass
- [ ] AD-02 Change a role: not run in this pass
- [x] AD-03 Deactivate and reactivate: pass (step 7)
- [ ] AD-04 Self-protection and the last-admin rule: not run in this pass
- [ ] AD-05 Assign a ticket to another agent: not run in this pass
- [x] AD-06 Audit log entries: pass (step 8)
- [x] AD-07 Metrics page and ranges: pass (step 8)
- [ ] AD-08 Delete any attachment: not run in this pass

#### Access control

- [x] AC-01 A customer cannot open admin pages: pass (step 9)
- [ ] AC-02 A customer cannot open another customer's ticket: not run in this pass
- [ ] AC-03 An agent cannot open admin pages: not run in this pass
- [ ] AC-04 A deactivated user is signed out: not run in this pass
- [ ] AC-05 Logged-out access: not run in this pass

#### Responsive

- [ ] R-01 Ticket list at 360 px: not run in this pass
- [ ] R-02 Ticket detail and forms at 360 px: not run in this pass
- [ ] R-03 200% zoom: not run in this pass

#### Production smoke test

- [x] P-01 Health shows production and the release: pass (step 10)
- [x] P-02 Login and ticket list on production: pass (step 10)
- [ ] P-03 No new Sentry issues: not run in this pass

Summary: 14 cases passed, 1 partly run (C-05), 23 not run in this pass, 0 failed.

### Failures

None in this pass.

| Case ID | What happened | Triage row |
|---|---|---|
| — | — | — |

### Sign-off

- [ ] Every case above is ticked or has a row under "Failures". **Not yet:** C-05 (PDF part)
  and the 23 cases not run in this pass are left for the next full run.
- [x] No open Must item in [the bug triage](bug-triage.md).
