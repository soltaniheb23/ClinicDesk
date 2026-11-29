# Manual test script (CD-27)

End-to-end checks of the customer, agent and admin flows, run by hand before a release. The
automated tests cover the rules one by one; this script checks that the deployed app works as
a whole. Record the results in [regression-2026-11.md](regression-2026-11.md) (or a copy for a
later run).

## Where each part runs

- **Staging** (<https://clinic-desk-sable.vercel.app>, API
  <https://clinicdesk-api-2uh0.onrender.com>): every group except the production smoke test.
  Staging sends real emails into the **Mailtrap sandbox** only.
- **Production** (<https://clinic-desk-b9eh.vercel.app>, API
  <https://clinicdesk-0g2v.onrender.com>): only the **Production smoke test** (P-01 to P-03),
  right after a release. It creates no data.
- **Only made-up test data.** Never a real patient, staff member, name or email address. Use
  addresses at `example.com` and titles like "QA printer test <date>".

## What you need

Test accounts on **staging** (described by role; the passwords are kept outside this
repository and are never written here):

| Account | Role | Notes |
|---|---|---|
| Customer test account | customer | Owns the tickets in the customer cases |
| Customer 2 | customer | Created in C-01; used in AC-02 |
| Agent test account | agent | Used in the agent cases |
| Agent 2 | agent | Created by an admin in AD-01 |
| Admin test account 1 | admin | Used in the admin cases |
| Admin test account 2 | admin | Needed for AD-04 (two admins) |

On **production**: one existing production test account for P-02.

Test files (made-up content):

| File | Used in |
|---|---|
| A small PNG (well under 2 MB) | C-05 |
| A small PDF (well under 2 MB) | C-05 |
| A `.txt` file renamed to `.png` | C-06 |
| A PNG or PDF over 2 MB | C-07 |

Also: access to the staging **Mailtrap** inbox (C-11, AG-08), a second browser or a private
window (AG-06, AD-04, AC-04), and on staging more than 10 tickets (AG-01).

## How to record a result

Each case has an empty row: write **pass** or **fail**, the date, and in Notes what you saw if
it differs from the expected result (with a screenshot if useful). A failed case becomes a row
in [the bug triage](bug-triage.md).

Run the groups in order: later cases use tickets and accounts from earlier ones.

## Cases

| ID | Case | Role |
|---|---|---|
| [C-01](#c-01-register-a-new-customer) | Register a new customer | Not logged in (becomes "customer 2") |
| [C-02](#c-02-log-out-and-log-in-wrong-password) | Log out and log in, wrong password | Customer test account |
| [C-03](#c-03-create-a-ticket-validation-errors) | Create a ticket: validation errors | Customer |
| [C-04](#c-04-create-a-ticket) | Create a ticket | Customer |
| [C-05](#c-05-attach-a-png-and-a-pdf) | Attach a PNG and a PDF | Customer |
| [C-06](#c-06-a-renamed-txt-file-is-refused) | A renamed .txt file is refused | Customer |
| [C-07](#c-07-a-file-over-2-mb-is-refused) | A file over 2 MB is refused | Customer |
| [C-08](#c-08-search-and-filter-own-tickets) | Search and filter own tickets | Customer |
| [C-09](#c-09-comment-and-never-see-internal-notes) | Comment, and never see internal notes | Customer |
| [C-10](#c-10-close-own-resolved-ticket) | Close own resolved ticket | Customer |
| [C-11](#c-11-email-to-the-customer-on-a-staff-reply-mailtrap) | Email to the customer on a staff reply (Mailtrap) | Customer, Agent |
| [AG-01](#ag-01-ticket-list-search-filters-sorting-pagination) | Ticket list: search, filters, sorting, pagination | Agent |
| [AG-02](#ag-02-sla-badges-and-the-sla-filter) | SLA badges and the SLA filter | Agent |
| [AG-03](#ag-03-ticket-detail) | Ticket detail | Agent |
| [AG-04](#ag-04-assign-to-me-and-unassign) | Assign to me and unassign | Agent |
| [AG-05](#ag-05-status-workflow) | Status workflow | Agent |
| [AG-06](#ag-06-a-forbidden-transition-is-refused) | A forbidden transition is refused | Agent |
| [AG-07](#ag-07-internal-note-and-public-reply) | Internal note and public reply | Agent |
| [AG-08](#ag-08-emails-to-staff-mailtrap) | Emails to staff (Mailtrap) | Customer, Agent |
| [AD-01](#ad-01-create-a-user) | Create a user | Admin 1 |
| [AD-02](#ad-02-change-a-role) | Change a role | Admin 1 |
| [AD-03](#ad-03-deactivate-and-reactivate) | Deactivate and reactivate | Admin 1, Agent 2 |
| [AD-04](#ad-04-self-protection-and-the-last-admin-rule) | Self-protection and the last-admin rule | Admin 1, Admin 2 |
| [AD-05](#ad-05-assign-a-ticket-to-another-agent) | Assign a ticket to another agent | Admin 1 |
| [AD-06](#ad-06-audit-log-entries) | Audit log entries | Admin 1 |
| [AD-07](#ad-07-metrics-page-and-ranges) | Metrics page and ranges | Admin 1 |
| [AD-08](#ad-08-delete-any-attachment) | Delete any attachment | Admin 1 |
| [AC-01](#ac-01-a-customer-cannot-open-admin-pages) | A customer cannot open admin pages | Customer |
| [AC-02](#ac-02-a-customer-cannot-open-another-customers-ticket) | A customer cannot open another customer's ticket | Customer 2 |
| [AC-03](#ac-03-an-agent-cannot-open-admin-pages) | An agent cannot open admin pages | Agent |
| [AC-04](#ac-04-a-deactivated-user-is-signed-out) | A deactivated user is signed out | Admin 1, Agent 2 |
| [AC-05](#ac-05-logged-out-access) | Logged-out access | Not logged in |
| [R-01](#r-01-ticket-list-at-360-px) | Ticket list at 360 px | Agent |
| [R-02](#r-02-ticket-detail-and-forms-at-360-px) | Ticket detail and forms at 360 px | Agent |
| [R-03](#r-03-200-zoom) | 200% zoom | Agent |
| [P-01](#p-01-health-shows-production-and-the-release) | Health shows production and the release | Nobody (curl or browser) |
| [P-02](#p-02-login-and-ticket-list-on-production) | Login and ticket list on production | Production test account |
| [P-03](#p-03-no-new-sentry-issues) | No new Sentry issues | Owner of the Sentry projects |

## Customer

### C-01 Register a new customer

- **Role:** Not logged in (becomes "customer 2")
- **Preconditions:** Staging client open, logged out.
- **Steps:**
  1. Open `/register`.
  2. Submit the form empty.
  3. Enter a name, `not-an-email` as the email and `short` as the password; submit.
  4. Enter a new made-up email (for example `customer2.<date>@example.com`) and a password of at least 8 characters; submit.
- **Expected:** Step 2: an error under each field. Step 3: "Enter a valid email address" and "Password must be at least 8 characters". Step 4: you land on `/tickets`; the top bar shows the name and the **Customer** badge, and no Users, Audit log or Metrics links. Note this account as "customer 2" for AC-02.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-02 Log out and log in, wrong password

- **Role:** Customer test account
- **Preconditions:** Customer test account exists.
- **Steps:**
  1. Click **Log out**.
  2. On `/login`, enter the customer email with a wrong password; submit.
  3. Enter the right password; submit.
- **Expected:** Step 1: back on `/login`. Step 2: "Invalid email or password", nothing else revealed. Step 3: `/tickets` with the customer name in the top bar.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-03 Create a ticket: validation errors

- **Role:** Customer
- **Preconditions:** Logged in as the customer test account.
- **Steps:**
  1. Click **New ticket**.
  2. Click **Submit** with all fields empty.
  3. Paste a title longer than 120 characters; submit.
- **Expected:** Step 2: "Title is required" and "Description is required"; nothing is created. Step 3: "Title must be at most 120 characters". The form keeps what was typed.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-04 Create a ticket

- **Role:** Customer
- **Preconditions:** Logged in as the customer test account.
- **Steps:**
  1. Click **New ticket**.
  2. Enter a made-up title (for example "QA printer test <date>") and description, category **IT**, priority **High**; click **Submit**.
  3. Open the new ticket from the list.
- **Expected:** Step 2: back on `/tickets` with "Ticket created: <title>"; the ticket is **Open**, **High**, **Unassigned**. There is no SLA column or SLA filter for a customer. Step 3: the detail shows the title, badges, category, "Created by" with the customer name, and the description; no status select and no assign controls.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-05 Attach a PNG and a PDF

- **Role:** Customer
- **Preconditions:** The ticket from C-04 is open. Test files: small PNG, small PDF.
- **Steps:**
  1. In **Attachments**, choose the small PNG and the small PDF together; click **Upload**.
  2. Click each file name to download it.
- **Expected:** Step 1: both files appear with their names, type and size, uploaded by the customer. Step 2: each downloads as a file (not opened in a new page) and opens correctly.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-06 A renamed .txt file is refused

- **Role:** Customer
- **Preconditions:** The ticket from C-04. Test file: a `.txt` renamed to `.png`.
- **Steps:**
  1. Choose the renamed file; click **Upload**.
- **Expected:** An error: `"<name>.png" is not a PNG, JPEG or PDF file. Only these types are allowed.` (from the server, which checks the content). The file is not in the list.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-07 A file over 2 MB is refused

- **Role:** Customer
- **Preconditions:** The ticket from C-04. Test file: any PNG or PDF over 2 MB.
- **Steps:**
  1. Choose the large file.
  2. Try to upload it.
- **Expected:** A message before upload: `"<name>" is <size>; the limit is 2 MB.` Nothing is uploaded. (If the browser lets it through, the server answers "Each file must be at most 2 MB." Note which one you saw.)

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-08 Search and filter own tickets

- **Role:** Customer
- **Preconditions:** The customer has at least 2 tickets with different statuses or titles.
- **Steps:**
  1. Type part of one title into **Search title**.
  2. Set **Status** to **Open**.
  3. Click **Clear filters**.
  4. Reload the page with a filter set.
- **Expected:** Only the customer's own tickets ever appear. Steps 1–2 narrow the list and update the URL; step 3 restores the full list; step 4 keeps the filters (they live in the URL). There are no **Assignee** or **SLA** filters for a customer.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-09 Comment, and never see internal notes

- **Role:** Customer
- **Preconditions:** AG-07 done: the agent wrote an internal note and a public reply on the C-04 ticket.
- **Steps:**
  1. Open the C-04 ticket as the customer.
  2. Post a comment.
- **Expected:** Step 1: the agent's public reply is shown; the internal note is **not** shown anywhere. Step 2: the comment appears at the end with the customer's name and "Customer". The "Internal note" checkbox is not offered to the customer.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-10 Close own resolved ticket

- **Role:** Customer
- **Preconditions:** AG-05 done: the C-04 ticket is **Resolved**.
- **Steps:**
  1. Open the C-04 ticket as the customer.
  2. Click **Close ticket**.
  3. Try to add a comment or a file.
- **Expected:** Step 1: a single **Close ticket** button (no status select). Step 2: the status becomes **Closed** with "Status changed to Closed.". Step 3: "This ticket is closed; no files can be added." and "This ticket is closed, so it does not accept new comments." (no comment form).

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### C-11 Email to the customer on a staff reply (Mailtrap)

- **Role:** Customer, Agent
- **Preconditions:** Staging email is on (Mailtrap sandbox). AG-07 done.
- **Steps:**
  1. Open the staging Mailtrap inbox.
  2. Find the email for the agent's public reply on the C-04 ticket.
- **Expected:** One email to the customer test account: subject `[ClinicDesk] New reply on #<6 chars>: <title>`, the agent's name, an excerpt of the reply and a link to `/tickets/<id>` on the staging client. No email for the internal note.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

## Agent

### AG-01 Ticket list: search, filters, sorting, pagination

- **Role:** Agent
- **Preconditions:** Logged in as the agent test account. More than 10 tickets exist on staging (made-up data).
- **Steps:**
  1. Open `/tickets`.
  2. Search a title; set **Status**, **Priority**, **Category** and **Assignee** (**Me**, then **Unassigned**).
  3. Click the **Status** and **Priority** column headers (or use **Sort by**).
  4. Clear the filters and go to page 2 with **Next**.
- **Expected:** Step 1: all customers' tickets, 10 per page, with an SLA column. Step 2: each filter narrows the list, "N tickets match your filters" is right, and the URL changes. Step 3: priority sorts by meaning (Urgent first or last), status by workflow order. Step 4: page 2 shows the next tickets; **Previous** works; "Page 2 of N" is right.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AG-02 SLA badges and the SLA filter

- **Role:** Agent
- **Preconditions:** Tickets with different priorities exist; at least one is old enough to be due soon or breached (urgent: due soon after 45 minutes, breached after 1 hour without a first response).
- **Steps:**
  1. Look at the SLA column.
  2. Set **SLA** to **Breached**, then **Due soon**.
  3. Open a ticket with an SLA badge.
- **Expected:** Step 1: badges read **On track**, **Due soon**, **Breached** or **Met** with "First response due …" or "Resolution due …" ("was due" when breached) in local time. Step 2: only matching tickets. Step 3: the same badge next to status and priority. A customer never sees any of this (C-04, C-08).

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AG-03 Ticket detail

- **Role:** Agent
- **Preconditions:** The C-04 ticket exists with attachments.
- **Steps:**
  1. Open the C-04 ticket.
- **Expected:** Title, status, priority and SLA badges; the status select; "Unassigned" with **Assign to me**; category, created by and date; the description; the two attachments; the comment thread.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AG-04 Assign to me and unassign

- **Role:** Agent
- **Preconditions:** The C-04 ticket is unassigned.
- **Steps:**
  1. Click **Assign to me**.
  2. Click **Unassign me**.
  3. Click **Assign to me** again.
- **Expected:** Step 1: "Assigned to <agent name>." and the line reads "Assigned to <agent name>". Step 2: "Ticket unassigned.". Step 3: assigned again (needed for AG-08).

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AG-05 Status workflow

- **Role:** Agent
- **Preconditions:** The C-04 ticket is **Open**.
- **Steps:**
  1. Choose **In progress**; click **Change status**.
  2. Choose **Waiting**; save. Then **In progress**, then **Resolved**.
  3. Look at the options offered at each step.
- **Expected:** Each change shows "Status changed to <status>." The select only offers the allowed next statuses (Open → In progress; In progress → Waiting or Resolved; Waiting → In progress or Resolved; Resolved → Closed or In progress). The ticket ends **Resolved** for C-10.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AG-06 A forbidden transition is refused

- **Role:** Agent
- **Preconditions:** A ticket in **Open**. Two browser tabs with that ticket open, both as the agent.
- **Steps:**
  1. Tab 1: change the status to **In progress**.
  2. Tab 2 (still showing Open, not reloaded): choose **In progress**; click **Change status**.
- **Expected:** Tab 2 shows an error: "Cannot change status from In progress to In progress"; the ticket is not changed. After a reload, tab 2 offers only the next allowed statuses.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AG-07 Internal note and public reply

- **Role:** Agent
- **Preconditions:** The C-04 ticket is open and has no staff reply yet.
- **Steps:**
  1. Write a comment, tick **Internal note (only agents and admins see it)**; post.
  2. Write a public comment (box not ticked); post.
  3. Look at the SLA badge.
- **Expected:** Step 1: the note appears highlighted with "Internal note". Step 2: a normal comment. Step 3: the first public reply stopped the first-response timer: the badge now refers to **Resolution** (unless the reply came after the first-response due time; then it stays **Breached**, "First response was due …").

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AG-08 Emails to staff (Mailtrap)

- **Role:** Customer, Agent
- **Preconditions:** Staging email is on. The C-04 ticket is assigned to the agent (AG-04).
- **Steps:**
  1. Check Mailtrap for the email sent when C-04 was created.
  2. As the customer, post a comment on C-04 (C-09); check Mailtrap.
- **Expected:** Step 1: one email per active agent and admin, subject `[ClinicDesk] New ticket #<6 chars>: <title>`; none to the customer. Step 2: one email to the assigned agent, subject `[ClinicDesk] New reply on #…`. No email ever shows an internal note.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

## Admin

### AD-01 Create a user

- **Role:** Admin 1
- **Preconditions:** Logged in as admin test account 1 on `/admin/users`.
- **Steps:**
  1. Click **New user**; create a made-up agent ("agent 2", `agent2.<date>@example.com`, a temporary password, role **Agent**).
  2. Create another user with the same email in capital letters.
- **Expected:** Step 1: the user appears in the list as **Agent**, **Active**. Step 2: "An account with this email already exists". The new agent can log in with the temporary password.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AD-02 Change a role

- **Role:** Admin 1
- **Preconditions:** "agent 2" from AD-01 exists.
- **Steps:**
  1. In agent 2's row, choose **Customer**; click **Save**.
  2. Change it back to **Agent**.
- **Expected:** Each save shows the new role in the row; focus stays on the control. If agent 2 is logged in elsewhere, their next request uses the new role (no SLA column as a customer).

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AD-03 Deactivate and reactivate

- **Role:** Admin 1, Agent 2
- **Preconditions:** "agent 2" exists.
- **Steps:**
  1. Click **Deactivate** in agent 2's row; click **Cancel**.
  2. Click **Deactivate** again and confirm.
  3. Try to log in as agent 2.
  4. Click **Reactivate**, confirm, and log in as agent 2 again.
- **Expected:** Step 1: the confirmation text, focus on **Cancel**, nothing changes. Step 2: status **Deactivated**. Step 3: "Invalid email or password" (the same as a wrong password). Step 4: **Active** again; agent 2 logs in with the old password.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AD-04 Self-protection and the last-admin rule

- **Role:** Admin 1, Admin 2
- **Preconditions:** Two admin test accounts on staging.
- **Steps:**
  1. Find your own row.
  2. Optional race test: log in as admin 1 and admin 2 in two different browsers. Each opens **Deactivate** on the other admin's row. Confirm in both browsers at the same moment.
  3. Afterwards, reactivate any admin that was deactivated.
- **Expected:** Step 1: your row is marked **You** and has no controls, so an admin cannot demote or deactivate themselves. Step 2: at most one change sticks; the other browser shows "The last active admin cannot be demoted or deactivated" or "The user was changed by someone else. Reload the list and try again." There is always at least one active admin. (Outside such a race the last-admin refusal cannot be reached from the UI; it is covered by the server tests.)

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AD-05 Assign a ticket to another agent

- **Role:** Admin 1
- **Preconditions:** A ticket and "agent 2" (active) exist.
- **Steps:**
  1. Open the ticket; in **Assign to** choose agent 2; click **Save**.
  2. Choose **Unassigned**; save.
- **Expected:** "Assigned to agent 2." then "Ticket unassigned.". Only active agents and admins are offered (plus the current assignee, if they were deactivated since).

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AD-06 Audit log entries

- **Role:** Admin 1
- **Preconditions:** C-01 to AD-05 have been run.
- **Steps:**
  1. Open **Audit log**.
  2. Filter by action: **Logged in**, **Failed login**, **Ticket status changed**, **Ticket assignment changed**, **Attachment added**, **Attachment removed**, **User created**, **User role changed**, **User access changed**.
  3. Set a date range with the end before the start.
- **Expected:** Step 2: an entry for each action done above, newest first, with who, when and the target (ticket title or user name). A failed login shows "Not logged in" as the person and the attempted email in the details. Nothing can be edited or deleted. Step 3: "The end date must be on or after the start date".

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AD-07 Metrics page and ranges

- **Role:** Admin 1
- **Preconditions:** Some tickets are open, some resolved.
- **Steps:**
  1. Open **Metrics**.
  2. Switch **Time range** to 7 days, 30 days, 90 days and All time.
  3. Compare "Open tickets" with the ticket list filtered to Open, In progress and Waiting.
- **Expected:** Each range updates the cards and the "Tickets per agent" table, and the URL. Open tickets and the SLA counts stay the same in every range (they are "now"); the average resolution time and resolved counts change with the range, or read "No resolved tickets in this range".

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AD-08 Delete any attachment

- **Role:** Admin 1
- **Preconditions:** The C-04 ticket has the customer's PNG.
- **Steps:**
  1. Delete the customer's PNG on the C-04 ticket.
- **Expected:** The file disappears from the list; the audit log shows "Attachment removed". (An agent can only delete their own files.)

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

## Access control

### AC-01 A customer cannot open admin pages

- **Role:** Customer
- **Preconditions:** Logged in as the customer test account.
- **Steps:**
  1. Type `/admin/users` in the address bar.
  2. Type `/audit-log`, then `/metrics`.
- **Expected:** Each time the app goes to `/tickets`. The top bar never shows Users, Audit log or Metrics for a customer.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AC-02 A customer cannot open another customer's ticket

- **Role:** Customer 2
- **Preconditions:** C-04 done (a ticket of the customer test account); note its URL.
- **Steps:**
  1. Log in as customer 2 (from C-01).
  2. Paste the C-04 ticket URL.
- **Expected:** "Ticket not found — This ticket does not exist or you do not have access to it." The same answer as for an id that does not exist.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AC-03 An agent cannot open admin pages

- **Role:** Agent
- **Preconditions:** Logged in as the agent test account.
- **Steps:**
  1. Type `/admin/users`, `/audit-log` and `/metrics`.
- **Expected:** Each time the app goes to `/tickets`.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AC-04 A deactivated user is signed out

- **Role:** Admin 1, Agent 2
- **Preconditions:** Agent 2 logged in in a second browser on `/tickets`.
- **Steps:**
  1. As admin 1, deactivate agent 2.
  2. In agent 2's browser, do anything that loads data (open a ticket, change a filter or reload).
  3. Reactivate agent 2.
- **Expected:** Step 2: agent 2 is sent to `/login` on that first request; the page they had open is not updated until they act. Step 3: agent 2 can log in again.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### AC-05 Logged-out access

- **Role:** Not logged in
- **Preconditions:** Logged out.
- **Steps:**
  1. Open `/tickets/new` directly.
  2. Log in.
- **Expected:** Step 1: `/login`. Step 2: after login the app opens `/tickets/new`, where you were going.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

## Responsive

### R-01 Ticket list at 360 px

- **Role:** Agent
- **Preconditions:** Browser developer tools, responsive mode at 360 px wide.
- **Steps:**
  1. Open `/tickets`.
  2. Scroll the whole page sideways.
- **Expected:** Each ticket is a card (title, status and priority, SLA, assignee, created date); filters are in one column; **Sort by** replaces the column headers; no horizontal page scroll.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### R-02 Ticket detail and forms at 360 px

- **Role:** Agent
- **Preconditions:** 360 px wide.
- **Steps:**
  1. Open a ticket with attachments and comments.
  2. Open **New ticket**.
- **Expected:** Everything stacks in one column, buttons are full width or easy to tap, long words and URLs wrap, no horizontal scroll.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### R-03 200% zoom

- **Role:** Agent
- **Preconditions:** Desktop browser at full width.
- **Steps:**
  1. Set the browser zoom to 200%; open `/tickets` and a ticket.
- **Expected:** The layout switches to the narrow version; all text and controls stay usable without horizontal scrolling.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

## Production smoke test

### P-01 Health shows production and the release

- **Role:** Nobody (curl or browser)
- **Preconditions:** A release was just deployed (docs/deployment.md, release checklist).
- **Steps:**
  1. Open `https://clinicdesk-0g2v.onrender.com/health` (the first request can take up to about a minute).
- **Expected:** `{"status":"ok","environment":"production","release":"<7 characters>"}`, and the release matches `git rev-parse --short origin/release`.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### P-02 Login and ticket list on production

- **Role:** Production test account
- **Preconditions:** An existing production test account. No new data is created on production.
- **Steps:**
  1. Open `https://clinic-desk-b9eh.vercel.app` and log in.
  2. Open the ticket list; log out.
- **Expected:** The login works and the list loads; there is no "Could not reach the ClinicDesk API". The browser console shows no CSP violation.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |

### P-03 No new Sentry issues

- **Role:** Owner of the Sentry projects
- **Preconditions:** Access to Sentry (org iheb-soltani).
- **Steps:**
  1. In `clinicdesk-api` and `clinicdesk-client`, filter Issues by environment **production** and the last hour.
- **Expected:** No new issues since the release.

| Result (pass/fail) | Date | Notes |
|---|---|---|
| | | |
