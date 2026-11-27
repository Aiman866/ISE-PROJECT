# Slice S01 — Register, verify & sign in

| Field | Value |
|---|---|
| Slice ID | S01 |
| Requirement(s) | FR-01, BR-01, BR-15 (check only), C-03, NFR-03 (auth boundary), EC-01, PRD D-07, D-14, D-15 |
| Lead member | Aakash Ijaz |
| Other contributors | — |
| plan.md version at start | v04 |
| plan.md version at end | v05 |
| Git branch | `slice/S01-register-verify` |
| Status | **Accepted & integrated** (23 Nov 2026) |

---

## Step 1 — Select slice
First slice in plan order (P1). No dependencies. Every other slice needs a signed-in verified student, so this comes first. It also creates the project skeleton (server + client) — only what this slice needs.

## Step 2 — Load context
Only this context is given to the agent for S01:
- **PRD:** FR-01, §11.1 (flow + EC-01), AC-FR01-1, AC-FR01-2, BR-01, BR-15, NFR-03, Appendix D: D-07 (admin seeded, duplicate email refused), D-14 (cookie session), D-15 (code values).
- **architecture.md:** §5.3 (shared infrastructure), §6.1 (Authentication module), §7.2 (central auth middleware), §8.2 (mail boundary), §14 (implementation notes).
- **ADRs:** ADR-003 (authentication boundary).
- **AGENTS.md:** §3, §6, §11, §13, §14.
- **Supporting artefacts:** `docs/design/option-lists.md` (allowed endings), `docs/design/data-model.md` §S01, `docs/design/api.md` §S01, `docs/design/wireframes.md` §S01.
- **Human decisions:** HD-23 (dev-only `gmail.com`), HD-25 (one-form registration).
- **Prior code:** none.

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| AC-FR01-1 | Allowed email + correct, unexpired code → account becomes Verified Student → taken to profile creation. |
| AC-FR01-2 | Email ending not allowed → refused, no code sent, supported universities (COMSATS, FAST, NUST) shown. |
| S01-3 (EC-01) | Wrong code → stays unverified, can retry; after 5 wrong attempts a new code is required; code expires after 10 min; resend only after 60 s. |
| S01-4 (D-07) | An email that already has a verified account (student or admin) cannot register again; an admin-removed email is refused (BR-15). |
| S01-5 (D-14, NFR-03) | Verified students and the admin sign in with email + password; unverified accounts cannot sign in; protected API routes refuse requests without a valid session; sign out ends the session. |

Planned checks: see `tests.md` (functional, negative, EP on email domains, BVA on code expiry / attempts / resend wait / password length).

### ✅ Gate 1 — Slice Readiness
- [x] Clear scope (register → verify → sign in/out; admin sign-in; no profile yet — S02)
- [x] Linked requirement(s)
- [x] Acceptance criteria
Result: **PASS** — 23 Nov 2026.

## Step 4 — Mode
**HITL.** Reason: this is the security boundary of the whole product (ASR-01), it sets the project structure every later slice copies, and it touches a real external service (Gmail). The human reviews the wireframes before coding and the result before acceptance.

## Step 5 — AI implementation
Human go-ahead 23 Nov 2026 ("ok" — wireframes and the re-register rule approved). Prompts: `prompts.md` P1–P2. Iterations: `iterations.md` (6 self-corrections).

Built:
- **server/**: `config/` (central values, option lists), `infrastructure/` (database, injectable clock, mail boundary), `shared/` (errors, error handler), `modules/auth/` (models, validation, service, controller, middleware, routes, index), `app.js` (composition root), `server.js`.
- **client/**: Vite + React Router; Register, Verify (with resend countdown), Sign in, top bar, placeholder landing pages for student/admin.
- Root `package.json` scripts; README setup and code structure.
- Libraries used: only approved ones (express, mongoose, bcrypt, jsonwebtoken, cookie-parser, nodemailer, dotenv, jest, supertest, react, react-dom, react-router-dom, vite, @vitejs/plugin-react).

## Step 6 — Checks
Automated: **31/31 pass** (`tests.md`, `test-output/`). Client build OK. Smoke test on real Atlas + Gmail OK. Manual inbox test T19 pending (human).

### ✅ Gate 2 — Functional Verification
- [x] Core behaviour works (AC-FR01-1, AC-FR01-2)  - [x] Negative cases handled (T02, T05–T07, T11, T12, T15, T16)  - [x] EP/BVA pass (domains; attempts 4/5; expiry 10:00/10:01; resend 59/60 s; password 7/8)
Result: **PASS** (T19 manual inbox check still to be run by the human).

### ✅ Gate 3 — Architecture / Constraint Check (AGENTS.md §13)
- [x] Auth checked once, in the central middleware; allowed endings are data, not hard-coded (seed only)
- [x] Auth models not imported outside `modules/auth` (grep: none)
- [x] Time rules read the injectable clock (grep: no `new Date()` / `Date.now()` in server rules)
- [x] Email only through the mail boundary (grep: nodemailer only in `infrastructure/mailer.js`)
- [x] No unapproved library; no business rule in React (client only displays; server enforces)
- [x] Secrets only in `.env` (grep of tracked files: none)
- [x] No open item silently resolved (one new rule — unverified re-register — approved by human before coding)
Result: **PASS**.

### ✅ Gate 4 — Regression / Integration Check
First slice: no earlier slices to break. Full suite 31/31; client builds and is served by the API on one origin.
Result: **PASS**.

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Accept** | Aakash Ijaz | Manual run with a real Gmail inbox worked end to end (T19); all automated tests pass; architecture checks pass. Feedback: the UI works but is too plain; it should grab users' attention. Deferred by the human to after the feature slices, so it does not block S01 (added to plan v05 as slice S18). |

Unnecessary functionality? None found: only register, verify, resend, sign in/out and two placeholder landing pages. Architecture respected (Gate 3).

## Step 8 — Integration
Branch `slice/S01-register-verify` merged into `main` and pushed to GitHub (merge commit in the Workflow Evidence Log).

## Step 9 — Context updates
- `plan.md` v04 → **v05**: S01 marked Accepted & integrated; new slice **S18 UI design pass** added after S16 (human feedback); S02 set as next.
- README: setup, run and code-structure sections (done in step 5).
- `docs/design/`: data-model, API and wireframes now include S01.
- No ADR or architecture change needed.
