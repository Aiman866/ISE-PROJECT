# Verified Student Platform

A website where verified students of **COMSATS, FAST and NUST (Islamabad)** find compatible friends, study partners and roommates by **Match Score**, connect safely, and organise **room listings, ride sharing and shared bills** with people they trust.

SE-1001 Introduction to Software Engineering — Section SE-3D — Deliverable 4 (AI-native development & final product).
**Team:** Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606) · **Client:** Samia Ali (COMSATS) · **Instructor:** Isma Ul Hassan

> **Status (25 Nov 2026):** all slices S01–S16 and S18–S35 built, tested and accepted (wave 2 = S23–S35); S17 final validation re-run after wave 2. Final report: [`docs/final-report.md`](docs/final-report.md). See [`plan.md`](plan.md) (v22).

---

## Project context (read in this order)

| Document | Purpose |
|---|---|
| [`PRD.md`](PRD.md) | Product requirements v1.8 (Appendix D = D4 decisions D-01…D-24) — FR-01..15, NFRs, business rules, 50 acceptance criteria, worked examples |
| [`architecture.md`](architecture.md) | Approved architecture: modular monolith, modules, ownership, dependency levels |
| [`docs/adr/`](docs/adr/) | ADR-001..005 — accepted architectural decisions |
| [`AGENTS.md`](AGENTS.md) | Rules for the AI coding agent |
| [`plan.md`](plan.md) | Living implementation plan (vertical slices, order, status) |
| [`docs/ASR_Analysis.md`](docs/ASR_Analysis.md) | Architecturally significant requirements |
| [`docs/design/`](docs/design/) | AI-generated supporting artefacts (option lists, API, data model, wireframes) |
| [`docs/final-report.md`](docs/final-report.md) | Final project report: scope, architecture, validation, CCP analysis, limitations |
| [`docs/demo-guide.md`](docs/demo-guide.md) | Demo script, where each required demo item is, expected questions |
| [`evidence/`](evidence/) | D4 workflow evidence: slice records, tests, decisions, plan history, contribution log, exported AI sessions (`evidence/ai-sessions/`), Gate 5 + traceability (`evidence/final-validation/`) |
| [`finalprojectrequirement.md`](finalprojectrequirement.md) | Course requirements for D4 |
| `ISE_Deliverable3/` | Untouched D3 baseline (for comparison) |

## Tech stack
MongoDB Atlas · Express.js · React (Vite, React Router) · Node.js 22 · Mongoose · bcrypt · JWT · Nodemailer (Gmail SMTP) · Jest + Supertest.

## Setup and run

**Prerequisites:** Node.js 22+, npm, internet access (MongoDB Atlas and Gmail SMTP).

1. **Configure secrets:** copy `.env.example` to `.env` in the project root and fill in:
   - `MONGO_URL`: MongoDB Atlas connection string. Atlas runs as a replica set, which the app needs for transactions. The app uses the database `verified_student_platform`; tests use `verified_student_platform_test`.
   - `SMTP_USER` / `SMTP_PASS`: Gmail address and app password used to send one-time codes.
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD`: the single admin account, created on first start.
   - `JWT_SECRET`: a long random string used to sign session cookies.
   - `DEV_ALLOWED_ENDINGS` (development only, optional): extra email endings for testing, e.g. `gmail.com`.
2. **Install:** `npm run install:all`
3. **Run the demo build** (one process, one origin): `npm start`, then open <http://localhost:4000>.
4. **Or develop with hot reload** (two terminals): `npm run dev:server` (API on :4000) and `npm run dev:client` (React on <http://localhost:5173>; `/api` is proxied to :4000).
5. **Demo data (development only):** `npm run seed:demo` creates 22 verified demo students (password `demo12345`) and 5 room listings, and clears rides, seats and shared expenses left by earlier testing. `zara.demo@nu.edu.pk`, `hassan.demo@nu.edu.pk` and `mehak.demo@nu.edu.pk` reproduce the PRD Appendix A examples. Re-run it before a demo.
6. **Tests:** `npm test` (about 17–20 min on Atlas; always in band) (Jest + Supertest against the Atlas test database; email is stubbed and time is controlled by a fake clock).

The demo runs locally on `http://localhost`. The database (Atlas) and email (Gmail) connections use TLS. A hosted deployment would need HTTPS (the session cookie is marked `Secure` when `NODE_ENV=production`).


## Access for evaluators

- **Secrets are not in the repository.** The `.env` file (database connection string, session secret, Gmail app password, admin account) is shared with the instructor privately; `.env.example` lists the names only.
- **Run:** put the private `.env` in the project root, then `npm run install:all`, `npm run seed:demo`, `npm start` and open http://localhost:4000 (details in Setup and run above).
- **Student demo accounts** (created by `npm run seed:demo`, password `demo12345`): `zara.demo@nu.edu.pk`, `hassan.demo@nu.edu.pk`, `mehak.demo@nu.edu.pk` and 19 more; walk-through in [`docs/demo-guide.md`](docs/demo-guide.md).
- **Admin:** the admin email and password are in the private `.env` only.
- **Landing page:** open the site signed out (e.g. a private window) and scroll slowly from the top.

## Code structure
```
server/src/
  server.js            entry point: connect DB, seed, listen
  app.js               composition root: wires modules (config, clock, mailer injected)
  config/              central configuration + fixed option lists (no magic numbers)
  infrastructure/      database, injectable clock, mail boundary
  shared/              AppError types, central error handler
  modules/<module>/    one folder per architecture module, layered inside:
    index.js           public interface (the only file other modules may import)
    *.routes.js        HTTP routes
    *.controller.js    HTTP only: request -> service -> response
    *.service.js       business rules
    *.models.js        data owned by this module (never imported elsewhere)
    *.validation.js    pure input checks
server/tests/          Jest + Supertest tests; IDs match evidence/slices/*/tests.md
client/src/
  api/                 fetch wrapper per API area
  auth/                session state (mirrors /api/auth/me)
  components/          shared UI pieces
  pages/               one file per screen
```
## How we work (AI-native workflow)
Stage 2 Validate & Plan → Stage 3 supporting artefacts (just in time) → Stage 4 slice-by-slice loop (select → load context → criteria/tests → HITL/AFK → AI implements → checks → human Accept/Revise/Reject → integrate → update plan) → Stage 5 final validation. Each slice has a branch `slice/Sxx-…` and an evidence folder in `evidence/slices/`.
