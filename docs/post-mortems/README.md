# Post-mortems

Written after an incident or an incident drill. They are **blameless**: they describe what
the systems and the steps did, never who is at fault, so that the next fix is about the
system. Each one ends with action items that become Trello tickets.

## Index

| Date | Title | Type | Severity | Action items |
|---|---|---|---|---|
| 2026-11-29 | [Bad `MONGODB_URI` on production](2026-11-29-bad-mongodb-uri.md) | Drill (CD-26) | Low | CD-52, CD-53; release checklist step (done) |

## Severity

| Severity | Meaning |
|---|---|
| **High** | Users cannot use a main flow (log in, create or work tickets), or data is lost or exposed |
| **Medium** | Users see errors or slowness, but there is a workaround; no data loss |
| **Low** | No user impact, but a risk or a gap in monitoring was found |

## Template

Copy this into a new file named `YYYY-MM-DD-short-title.md`, fill in every section and add a
row to the index. Use only facts that were observed or written down at the time; mark
approximate times with `~` and state the time zone. Never write a secret or any part of one.

```markdown
# Post-mortem: <title> (<date>)

- **Type:** real incident or drill (ticket)
- **Environment:** <staging or production, services and URLs>
- **Written by:** <ticket>. Blameless.

## Summary
<3–4 sentences: what broke, who was affected, how it was found, how it was fixed.>

## Severity and duration
<Severity from the scale in docs/post-mortems/README.md, and why. How long users were
affected, and how long a hidden risk lasted.>

## What happened
<The sequence of events in the system, with file paths and line numbers where useful.>

## Timeline
<Time zone.>

| Time | Event |
|---|---|
| | |

## Detection
| Signal | Noticed it? | Why |
|---|---|---|
| | | |

## Impact
<Users, data, risk.>

## Root cause
<One or two sentences, then the 5 whys in short.>

## Fix
<What was done and how long it took.>

## What went well

## What went wrong and gaps

## Prevention and action items
| Item | Ticket | Priority | Owner | Status |
|---|---|---|---|---|
| | | | | |

## Not done
<Anything planned but not done, and what it would have shown.>

## Lessons for the next drill or incident
```
