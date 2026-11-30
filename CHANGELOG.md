# Changelog

All notable changes to ClinicDesk are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-11-30

The first production release. Production runs commit `4455f0c` (released 2026-11-29); this
entry also covers the documentation-only changes after it (CD-32, CD-33). Full details, with
every ticket number: [release notes v1.0.0](docs/release-notes/v1.0.0.md).

### Added

- **Tickets and workflow:** create, list, filter, search and sort tickets; a five-step status
  workflow with guarded updates; claiming and assigning tickets (CD-10 to CD-13, CD-17).
- **Collaboration:** comments with internal notes for staff; PNG, JPEG and PDF attachments
  checked by content (CD-14, CD-18).
- **SLA and notifications:** SLA due dates, states, badge and filter for staff; email on new
  tickets and replies, off by default and off in production (CD-21, CD-22).
- **Admin and audit:** user management with last-admin safeguards; an append-only audit log;
  a team metrics page (CD-19, CD-20, CD-23).
- **Security:** registration, login and role-based access on every route; CORS preflight;
  helmet, a strict client CSP, a CORS allowlist, rate limits and an OWASP Top 10 review
  (CD-8, CD-9, CD-24, CD-34, CD-35).
- **Operations and quality:** CI, staging and production with a release branch and a written
  rollback, `/health` with the environment and the released commit, Sentry error monitoring,
  a responsive layout, an incident drill with a post-mortem, and a bug triage and regression
  pass (CD-3, CD-6, CD-15, CD-16, CD-25 to CD-28, CD-36).
- **Documentation:** README, architecture, wireframes and design tokens, the OpenAPI contract
  published as Swagger UI, the contribution guide, the case study, these release notes and the
  retro (CD-2, CD-4, CD-5, CD-7, CD-29, CD-30, CD-32, CD-33).

### Fixed

- Focus after saving and after a refused deactivate or reactivate on the users page, where
  flaky focus tests caused two CI failures (pull request #35, CD-47).
- The client CSP listed a guessed API URL, so every API call failed; it now lists the real
  Render URL, pinned by a test (CD-24, pull request #25).
- The login rate limit never triggered behind Cloudflare on Render; the limiters now key on
  `CF-Connecting-IP` (CD-24, pull request #26).

### Known issues

- README screenshots predate the SLA badges, attachments and metrics (B4).
- Startup errors do not reach Sentry (CD-52); `/health` is liveness only (CD-53).
- Four client tests can time out on a cold first run (CD-50); small cleanups (CD-51).
- Documented limits: one clinic only (CD-37), in-memory rate limits (CD-39), no client source
  maps (CD-48), no email retry queue (CD-49), token in `sessionStorage` (CD-41), no password
  reset (CD-38), no automatic database backups on the free tier, cold starts on the free API.

See [Known issues](docs/release-notes/v1.0.0.md#known-issues) in the release notes for the
details and sources.

[1.0.0]: docs/release-notes/v1.0.0.md
