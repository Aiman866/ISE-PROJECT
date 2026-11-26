# Demo Guide — Verified Student Platform (D4, 27 Nov 2026)

Use this to rehearse. Each "Final Demo Must Show" item from `finalprojectrequirement.md` §11 is mapped to exactly what to open. Target: **15–20 minutes**.

## 0. Before the demo (15 min earlier)
1. `npm run seed:demo` → fresh demo data (22 students, 5 listings; rides/seats/bills cleared).
2. `npm start` → open <http://localhost:4000>. Hard refresh (Ctrl+Shift+R).
3. Two browser windows: a normal one (student) and an Incognito one (admin or second student).
4. Open in tabs: `plan.md`, `evidence/plan-history/`, `evidence/workflow-evidence-log.md`, `evidence/slices/S02-profile/`, `docs/final-report.md`, `evidence/final-validation/gate5-final-check.md`, GitHub branches page.
5. Phone (or Chrome DevTools at 360 px) ready to show the mobile layout.

Demo accounts (password `demo12345`): `zara.demo@nu.edu.pk` (friend matches, PRD A.1), `hassan.demo@nu.edu.pk` (study partner, A.2), `mehak.demo@nu.edu.pk` (roommate, A.3), `omar.demo@nu.edu.pk` (rides). Admin: the account in `.env`.

## 1. Product walk-through (≈ 8 min) — "working product and major flows", "core requirements"
| # | Show | Say (one line) | FR |
|---|---|---|---|
| 1 | Register a new student with a real inbox → code email → verify | Only allowed university endings; code hashed, 10 min, 5 attempts | FR-01 |
| 2 | Create profile (+ photo) | University and email fixed; contact number never in ordinary reads | FR-02 |
| 3 | Zara → Matches → Friend: Daniyal 86, Hira 70, Sana 50, Bilal 40, Kamran 40 | Exactly PRD Appendix A.1; exact fractions + half-up rounding; tie-break BR-22 | FR-03 |
| 4 | Filter by degree/semester, name search, page 2 | Filters never change scores; ranking done before paging | FR-03, D-22, D-23 |
| 5 | Send a friend request → accept in the other window → WhatsApp contact appears | Contact only after mutual acceptance (Contact Visibility policy) | FR-04, NFR-03 |
| 6 | Block from the profile → both disappear for each other → Blocked list → unblock | One transaction across modules (Lifecycle coordinator) | FR-05, D-20 |
| 7 | Mehak → Rooms: budget + area filter, listings ordered by roommate score, "Match Score not available" last | Same scoring engine reused | FR-06/07 |
| 8 | Omar offers a ride → Mehak requests → Omar accepts → contact shared; same time again → refused | Last seat guarded atomically; overlap guarded by a unique index | FR-08–10 |
| 9 | Bills: PKR 1,001 equal split → 501 + 500, mark paid → Settled, edit locked | Record only, no money moves | FR-12/13 |
| 10 | Admin: Overview → Students → Reports → Ride disputes → Email endings (add one live) | Counts only, no who-with-whom (HD-40) | FR-15 |
| 11 | Phone width: Matches and Rooms at 360 px | NFR-04 checked page by page | NFR-04 |

Ride completion/ratings need a past departure: run `node scripts/smoke.js completion` in `server/` beforehand, then show Omar's and Mehak's Rides page and the admin Ride disputes tab — or show the fake-clock tests (`ride-completion.test.js`, `acceptance.rides-expenses.test.js`).

### 1b. Wave 2 highlights (≈ 4 min) — the "wow" part
| # | Show | Say |
|---|---|---|
| 1 | Open the site signed out (use another browser or 127.0.0.1) and scroll slowly from the top | Students walk in → pairs link → phone zoom opens into the hero → campuses scroll sideways → every section has its own scroll effect; real campus photos, no fake numbers, no new libraries |
| 2 | Sign in → Home dashboard | One screen: requests, money, next ride, top matches, profile strength |
| 3 | Matches → open "Why this match?" on Daniyal (86 %) | 56 + 30 = 86, straight from the engine |
| 4 | Matches → Roommates (Mehak) → "Show suggested groups" | Group score = weakest pair (HD-44 Q6) |
| 5 | Rooms (Mehak) → Order: Best fit; Save this search | Best fit = 70 % match + 20 budget + 10 move-in; alerts arrive in the app |
| 6 | Rides → My rides → Offer a ride → Repeat weekly | Clashing days are skipped and listed (BR-07) |
| 7 | Bills → Settle up | Net per person across bills |
| 8 | A student profile | Campus banner + trust badges; no-shows stay private (BR-24) |
| 9 | Admin → Overview | Charts are counts only (HD-40) |

## 2. Process evidence (≈ 7 min)
| §11 item | Open | Point at |
|---|---|---|
| Evolution of `plan.md` | `evidence/plan-history/` (v01–v19) + `plan.md` v20 §7 change history | v05 (S18 added after S01 review), v06 (photo scope change), v14 (S09 merged into S08), v15 (testing deferred, HD-37) |
| Vertical-slice decomposition | `plan.md` §3 table + dependency sketch | each slice = UI → API → service → DB → tests |
| One complete implementation loop | `evidence/slices/S05-connections/slice-record.md` | Steps 1–9, Gates 1–4, Revise → Accept, merge commit, plan v10 |
| An AI output revised or rejected | **Best example: the landing page (S23) — 8 Revise loops, `evidence/slices/S23-landing-page/` with before/after screenshots.** Also | `evidence/slices/S02-profile/iterations.md` (3 Revise loops) and `evidence/slices/S22-admin-overview/prompts.md` (AI stopped and asked; invented Mongoose helper caught) | human found the edit bug the tests missed |
| Integration of multiple slices | GitHub branches (`slice/S01…S22`) + `git log --oneline --graph` merges | Lifecycle coordinator uses 5 modules in one transaction |
| Basic testing/validation evidence | `evidence/test-runs/2026-11-25-full-suite-S17-final.md`, `evidence/final-validation/traceability-matrix.md` (50/50 ACs), `gate5-final-check.md` | EP/BVA examples: rent 999/1,000/200,000/200,001; 48 h exactly accepted, +1 ms refused |
| One CCP trade-off / alternative | `docs/final-report.md` §7 | Privacy vs convenience (no in-app chat, HD-32); microservices vs modular monolith (ADR-001) |
| Individual contributions | `evidence/group-contribution-log.md` | each member names their slices |
| AI conversations | `evidence/ai-sessions/` (exported transcripts, secrets redacted) | real prompts with timestamps |

## 3. Questions to expect (every member should be able to answer)
| Question | Short answer |
|---|---|
| Why a modular monolith, not microservices? | Seat allocation and block/delete cascades need one transaction; microservices would need distributed transactions for a 3-person, few-thousand-user project (ADR-001). |
| How do you stop two people taking the last seat? | Conditional atomic update on `acceptedSeats < seatsOffered` inside a transaction; tested with two simultaneous accepts (rides T16). |
| How is the Match Score calculated? | Σ(weight × similarity) / Σweights × 100 with exact fractions, half-up rounding; similarity rules per field in BR-20; candidates missing a field are not listed (BR-21). |
| Where is it stored? | Nowhere — computed on request so it is never stale; ~0.3 s for a search (NFR-02 table). |
| Who can see a phone number? | Only the two students in an accepted Connection or accepted, non-cancelled seat; decided in one place (Contact Visibility policy) at read time. |
| What happens if nobody opens the app after a ride? | A 60-second sweep and lazy "settle" on every read apply the same idempotent rules; outcomes use stored timestamps, so late processing gives the same result. |
| How did you use AI, and what did you not accept? | AI implemented slices under AGENTS.md rules; humans decided Accept/Revise (S02 ×3, S05), scope (photo, unblock, pagination, admin overview), and the AI had to ask before any architecture change (S22). |
| What would you change at larger scale? | Multiple instances need a lease for the sweep; per-category candidate indexes; HTTPS hosting; restrict Atlas network access. |
| What was hardest? | The ride state machine with time windows, and keeping cross-module cascades in one transaction without breaking module ownership. |
| What is not done / known limits? | See final report §8 (single instance, Atlas open IP list, NFR-01 timed by the team). |
