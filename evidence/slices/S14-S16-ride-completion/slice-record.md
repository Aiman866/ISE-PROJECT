# Slices S14 + S15 + S16 — Ride completion, ratings, Ride Disputes

Built together on one branch because all three change the same seat state machine (one owner
of seat outcomes: Rides, architecture §6.7). Each keeps its own requirement set below.

| Field | Value |
|---|---|
| Slice IDs | S14 (completion + no-shows), S15 (ratings + correction), S16 (disputes + rating challenges + admin tab) |
| Requirement(s) | FR-11, FR-15 (disputes); BR-19, BR-23, BR-24, BR-25, BR-26, BR-27; EC-17, EC-18, EC-36; HD-11; AC-FR11-*, AC-FR15-4, AC-FR15-5 |
| Lead member | Aakash Ijaz (provisional, HD-42 — ownership to be confirmed by the team) |
| plan.md version at start | v15 (combined build to be recorded in the next plan version) |
| Git branch | `slice/S14-S16-ride-completion` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-41) |

## Step 2 — Context
PRD §8 BR-19, BR-23 … BR-27 (table copied below and checked line by line), §11 flow "Complete and rate a ride", architecture §6.7, ADR-005 (sweep + lazy settle, idempotent).

## Design decisions (AI)
1. **Pure rules** in `rides/seat.state.js` (`windowFor`, `canMark`, `decideOutcome`, `OUTCOME_TABLE`) — no I/O, so boundaries are exact: a mark at exactly 48 h is accepted, 1 ms later refused.
2. **One idempotent settle function** (`ride.completion.js#settleSeat`): departure notice once, 24 h reminder once to whoever has not marked, outcome when both "rode" or when the window closes. Every step is a conditional update ("only if still unset"), so the **periodic sweep** (native `setInterval`, 60 s, `unref`, plus a catch-up run at start-up — started from `server.js` only) and **lazy settling** on `GET /rides/mine`, `GET /rides/:id` and the admin queue can all run it safely (ADR-005). No new library.
3. Seat completion/rating/dispute fields live on the Seat Request (Rides owns them). Disputed seats get `dispute.status = open` automatically (BR-27).
4. Ratings: 1–5 required; one per seat; one correction ≤ 24 h and inside the 7-day window; removed rating cannot be replaced; no new rating if the owner left (HD-11). Others see average (1 dp) only from 3 ratings, else "New – n ratings"; the owner sees ratings with the ride but **no rider id/name**; the admin sees both names.
5. Admin decisions: confirmation → Completed (new 7-day window from the decision) / No-show / Not determined; challenge → Keep / Remove. Both students notified; one of each kind per seat (conditional update on `status: open`).
6. Account deletion (S13 cascade) now also closes departed, still-unconfirmed seats as Not completed (HD-11).

### BR-23 table as implemented (printed from `decideOutcome` after the window)
| Rider \ Owner | Rode | No-show | no mark |
|---|---|---|---|
| I rode | completed | disputed | notCompleted |
| I did not ride | noShow | noShow | noShow |
| The owner did not show | disputed | notCompleted | notCompleted |
| no mark | notCompleted | noShow | notCompleted |
Matches PRD BR-23 exactly. Both "rode" before the window ends → completed immediately; any other combination at 47 h → still open.

### Gate 1 — PASS (23 Nov 2026)

## Step 5 — AI implementation
- **server:** `rides/seat.state.js`, `rides/ride.completion.js`, seat fields in `ride.models.js`, config `rides.*` named values, routes `POST /rides/seats/:id/{mark,rating,challenge}`, `GET /rides/ratings/received`, admin `GET /admin/disputes`, `POST /admin/disputes/:seatId/{confirmation,challenge}`; `completionView` + owner rating summaries in `ride.service.js`; `myNoShows`; sweep started in `server.js`.
- **client:** `SeatCompletion.jsx` (mark buttons, 1–5 star rating + one correction, outcome badges, report-the-owner hint), `RatingBadge` on ride owners, owner's departed rides with per-rider confirmation, "Ratings you received" with Challenge (two factual grounds), "Your no-shows: n"; Admin → **Ride disputes** tab (`DisputesPanel.jsx`).

## Step 6 — Checks (HD-37: build + smoke only)
Client build OK. Pure table check above. `node scripts/smoke.js completion` (rides booked via the API, departure then moved into the past in the **dev** database):
rate before completion 409 (BR-19) · both rode → **completed**, canRate · 0 stars 400 · rate 3 → 200 · correct to 4 → 200 · second correction 409 (BR-26) · rider "I rode" + owner "No-show", window passed → **in admin queue** with both marks · late mark 409 · admin confirm no-show 200 · decide twice 409 · rider no-show count **1** (BR-24) · owner sees the rating with no rider identity · challenge without a factual ground 400 · challenge 200 · second challenge 409 · admin remove rating 200 · rider cannot re-rate 409.
Smoke slip: first run used destination "Blue Area", which is not in the option list (400) → changed to H-12.
**Note for S17:** smoke runs leave rides/seats in the dev database (Mehak now has 1 demo no-show); the demo seed should clear demo students' rides/seats/expenses before the demo.
Automated tests (test phase, 23 Nov 2026): `server/tests/ride-completion.test.js` — **38/38 pass**. First run found a **real defect** (admin decision before any settle → 409); fixed with lazy settle on change + 404 for malformed ids; regression test T27. Details: `tests.md`.

## Step 7 — Human review (batch, HD-38)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |
| 1 (batch) | **Accept** | Aakash Ijaz | Manual test of the slice in the running app after the test phase (HD-38); no Revise items reported (HD-41, 25 Nov 2026). |

## Step 8 — Integration
Merged into `main` before review (HD-38, git log "93a5367 Merge slices S14-S16"); acceptance confirmed 25 Nov 2026. Regression: S17 full suite (`../../test-runs/2026-11-25-full-suite-S17.md`).

## Step 9 — Context updates
- `plan.md` → **v16** (v15 saved in `evidence/plan-history/`). S14, S15, S16 rows set to Accepted; combined build recorded in v16 change history.
