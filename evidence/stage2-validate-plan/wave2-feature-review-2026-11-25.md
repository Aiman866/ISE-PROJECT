# Wave 2 feature review — Gate 1 for 15 requested features (25 Nov 2026)

**Trigger:** team request (HD-43): "ok build them all … first make a plan.md … dont code … make a list to yourself … dont do anything that is causing blunder like prd or anything that isnt allowed".
**What this file is:** the AI's working list. Every feature was checked against `PRD.md` v1.8 (incl. non-goals NG1–NG7, BR-xx), `AGENTS.md` (§4 ownership and dependency table, §5 policy/coordinator, §6 auth, §7 matching, §8 transactions, §9 notifications, §11 scope) and the ADRs **before** any code. Nothing here is built yet. Items marked **DECISION** need a human answer before that slice starts (AGENTS.md golden rule: stop and ask).

Verdict key: **OK** = fits the approved documents, needs only a PRD Appendix D entry (new behaviour must be recorded, finalprojectrequirement §4) · **OK-COND** = fits if built the way described · **DECISION** = changes a PRD rule or an approved boundary · **BLOCKED** = conflicts with a PRD non-goal.

## 1. Per-feature check

| # | Feature | Verdict | Rule check (what could go wrong) | How to build it inside the rules | Module(s) / data | Effort |
|---|---|---|---|---|---|---|
| 1 | Landing page | **OK-COND** | AGENTS §6: no new public API routes without approval. | Static client page for signed-out visitors only; **no live numbers** from the database (a public stats endpoint would be a new public route). | client only | 2–3 h |
| 2 | "Why this match" breakdown | **OK** | AGENTS §7: no scoring in the client; never store scores. Privacy: the per-field values are already visible on the public profile (roommate fields are in `toPublicProfile`). | Matching already returns exact per-field `contributions` (`engine/scoring.js`); expose them in the API response (match + room listing). Client only draws bars. Per-field shares shown as whole % of the field's weight — labelled as approximate so they never "disagree" with the rounded total. | Matching (response shape only) | 2–3 h |
| 3 | Trust badges | **DECISION (Q2)** | **BR-24:** the no-show count is shown *only* to the rider and to an owner reviewing that rider's Seat Request — a public "0 no-shows" badge breaks this. **BR-25:** average only from 3 ratings ("New – n" before). | Badges from data already public: "Verified FAST/NUST/COMSATS student" (university is fixed, verified at sign-up), "Member since" (`registeredAt`), ride rating exactly per BR-25, completed rides count. No-show badge only where BR-24 already allows it (owner reviewing a seat request). | Profiles, Rides (read interface) | 2–3 h |
| 4 | Settle-up per person | **OK** | BR-10 (only the payer marks paid), BR-16 ("Deleted student"), Shared Expenses must not call the policy. | Server-side summary in Shared Expenses: per other student, net "you owe / owes you" over open bills; "Deleted student" grouped; names via the existing bulk profile read in the client. Read-only — marking paid stays per share. | Shared Expenses | 2 h |
| 5 | Toasts, skeleton loaders, transitions | **OK** | No new library (AGENTS §11). Accessibility: respect reduced motion. | CSS + small React components; replaces success notices with toasts where suitable (errors stay inline). | client only | 2–3 h |
| 6 | Home dashboard | **OK-COND** | A new backend "dashboard" module would need arrows to 6 modules — a **new module and dependency arrows need approval** (AGENTS §4.3, §12). | **Client composes existing endpoints in parallel** (profile readiness, requests, my rides, expenses summary from #4, matches page 1, notifications). No new server module, no business rule in the client (it only displays server results). | client (+ #4, #7 endpoints) | 4 h |
| 7 | Profile strength ring + tips | **OK** | BR-21 decides which fields each category needs; the client must not decide it. | Profiles already returns `matchReadiness` (per category); add the missing field names so the client can say "Add study habits to unlock study-partner matches". Ring = share of required fields filled, computed on the server. | Profiles | 2 h |
| 8 | Room listing details (amenities, girls/boys-only) | **DECISION (Q3)** | New fields on Room Listings = new product behaviour (PRD D-entry). "Girls/boys only" is a **new gender rule** next to BR-14 (seeker's same-gender limit). | Amenity flags (furnished, AC, Wi-Fi, gas, parking, attached bath) as an option list in central configuration; filter chips in search. Gender rule: see Q3. | Rooms (owns roomListings) | 3–4 h |
| 9 | Return trip + recurring commute | **DECISION (Q4)** | BR-07 overlap (same owner + same departure) is guarded by a partial unique index; each occurrence must still obey it. Completion/ratings work per Ride Offer. | Return trip = prefilled form with from/to swapped. Recurring = "repeat on Mon–Fri for N weeks" creates **separate Ride Offers** in one transaction (each its own seats, completion, ratings). Limit N in central configuration. Behaviour on a clash: see Q4. | Rides | 4–5 h |
| 10 | Admin charts | **OK** | HD-40: counts only, no who-with-whom. Administration → Authentication is already allowed. | Simple inline SVG bar charts (no chart library) on the Overview tab; sign-ups per university and per day (new count function in Authentication, counts only). | Administration, Authentication (count fn), client | 3 h |
| 11 | "Best room for you" ranking | **DECISION (Q5)** | **FR-06 / BR-22 fix the order** (Match Score, then tie-breaks). A combined ranking is a **new scoring rule**; AGENTS §7: no scoring outside the engine, weights in config. | Keep Match Score as the default order. Add an optional sort "Best fit" computed **in the Matching engine** from explainable parts (Match Score, how far under budget, move-in date closeness), weights in central configuration, shown with its parts. Needs a PRD entry and team approval. | Matching (engine), Rooms | 6–8 h |
| 12 | Group roommate matching | **DECISION (Q6)** | New capability. Privacy: showing the score **between two other students** reveals more than today; the pair must also be visible to each other (no block either way — policy check per pair). BR-14, BR-21 still apply. | Engine scores pairs among the searcher's top N roommate candidates (N in config, e.g. 10 → 45 pairs). Group score definition: see Q6. Only suggestions with links; requests are still sent one by one (FR-04). | Matching, policy (bulk filter per pair) | 6–8 h |
| 13 | Ride fuel-cost split | **BLOCKED (Q1)** | **PRD NG4: "Payments, fares or money transfers inside the platform" is a non-goal**; AGENTS §11 lists "fares" as excluded. A fuel split per rider is a fare. Recording it as a Shared Expense also fails **EC-19** (participants must be Connections; riders usually are not). | Not built unless the team **reverses NG4** (client scope). Recommendation: **drop**. | — | — |
| 14 | Saved searches + alerts | **OK-COND (Q7)** | New collection → ownership must be decided (AGENTS §4.1, §12). Notifications must be written in the same transaction as the cause, pull model only (ADR-004). Deletion cascade must remove them (BR-12 list). | `savedSearches` owned by **Rooms** (room filters) — and by Rides for ride filters if wanted. When a listing/ride is created, the owning module finds matching saved searches (filters only, never scores) and writes one notification per search, inside the create transaction; one alert per listing per search (unique index). Max saved searches per student in config. Removed in delete/admin-removal cascade. | Rooms (+ Rides), Notifications, Lifecycle coordinator (cascade step) | 6–8 h |
| 15 | Ride reliability / safety line | **DECISION (Q2)** | **BR-24: "No count is kept for owners"**; no-shows only visible in the two allowed places. Dispute counts per student are not public anywhere in the PRD. | Merge into #3: owner card shows verified university, rating per BR-25 and completed-rides count — all already allowed. No new composite "safety score" unless the team changes BR-24. | Rides (read) | with #3 |

## 2. Decisions needed before the affected slice starts

| Q | Feature | Question | AI recommendation |
|---|---|---|---|
| Q1 | #13 | Reverse non-goal NG4 to allow a fuel split? | **No — drop #13.** It breaks NG4 and EC-19; the PRD says it is beyond the team's control. |
| Q2 | #3, #15 | Show no-shows/disputes publicly, or keep BR-24? | **Keep BR-24.** Merge #15 into #3 using university, BR-25 rating, completed rides, member since. |
| Q3 | #8 | "Girls only / boys only" on a listing: (a) a label only, (b) hide the listing from students of the other gender, (c) leave it out? | **(b)** with a clear label — it matches BR-14's intent and the PRD's gender field (D-01); record as PRD D-entry. |
| Q4 | #9 | If one day of a repeating ride clashes with an existing ride (BR-07): refuse the whole series, or create the rest and list the skipped days? | **Create the rest and list the skipped days** (each day is still guarded by the index). Max 4 weeks ahead. |
| Q5 | #11 | Allow an extra "Best fit" sort next to the PRD order (default stays Match Score)? Parts: Match Score 70 %, budget fit 20 %, move-in closeness 10 %? | **Yes, as an optional sort**, default unchanged, parts shown, weights in config. |
| Q6 | #12 | Group score = the **lowest** of the three pair scores (no weak link), or the **average**? | **Lowest pair score** — a trio only works if every pair gets on; also easiest to explain. |
| Q7 | #14 | New collection `savedSearches` owned by Rooms (and a ride version owned by Rides)? Alerts for rooms only, or rooms and rides? | **Rooms and Rides each own their own saved searches**; both get alerts. |
| Q8 | all | Order and scope cut: 14 features ≈ 55–65 h of work with ~2 days left. Build in the priority order below and cut from the bottom on 26 Nov evening (plan.md scope-cut rule)? | **Yes.** The demo must only show what works (finalprojectrequirement §2.4). |

### Answers (HD-44, 25 Nov 2026)
All eight recommendations accepted: Q1 drop #13 · Q2 keep BR-24 · Q3 hide from the other gender + label · Q4 skip clashing days, max 4 weeks · Q5 optional Best fit 70/20/10 in the engine · Q6 lowest pair score · Q7 Rooms and Rides each own saved searches, alerts for both · Q8 build in order, scope cut 26 Nov evening.

## 3. Slices (proposed; each = one branch, records, tests, human Accept)

| Order | Slice | Features | Why this order | Depends on |
|---|---|---|---|---|
| 1 | S23 Landing page | #1 | First impression; no risk | — |
| 2 | S24 Why-this-match breakdown | #2 | Shows the core algorithm; small | S03 |
| 3 | S25 Profile strength + tips | #7 | Needed by the dashboard | S02 |
| 4 | S26 Trust badges (+ #15 safe parts) | #3, #15 | Trust theme; after Q2 | S14–S16 |
| 5 | S27 Settle-up per person | #4 | Needed by the dashboard | S12 |
| 6 | S28 Home dashboard | #6 | Ties the product together | S25, S27 |
| 7 | S29 UI feel: toasts, skeletons, transitions | #5 | Polish on every screen once screens are final | S23–S28 |
| 8 | S30 Admin charts | #10 | Evaluator opens the admin panel | S22 |
| 9 | S31 Room listing details + filters | #8 | After Q3 | S08 |
| 10 | S32 Saved searches + alerts | #14 | Difficult; after Q7 | S31, S10 |
| 11 | S33 Return trip + recurring commute | #9 | After Q4 | S10 |
| 12 | S34 Best-fit room sort | #11 | Difficult; after Q5 | S31 |
| 13 | S35 Group roommate matching | #12 | Difficult; after Q6 | S04 |
| — | ~~#13 fuel split~~ | #13 | Blocked by NG4 (Q1) | — |
| last | S17 re-run (Gate 5 again) | — | Full suite, NFR-02, 360 px for the new screens, demo seed | all |

## 4. Rules I will follow for every wave-2 slice (my checklist)
1. Gate 1 in the slice folder before code; Q answered if the slice depends on one.
2. PRD Appendix D entry (D-25 onwards) for every new behaviour — **before or while** building; PRD → v1.9; context-change log row.
3. Server owns every rule: client only displays (AGENTS §13). Scores only from the engine; weights/limits in central configuration; no magic numbers.
4. Ownership: only the owning module touches its collection; new arrows or collections only with a recorded human decision.
5. Writes that belong together in one transaction; notifications inside it; no push/real-time; no new library.
6. Tests per slice: functional + negative + EP/BVA where meaningful; run that slice's tests while building; the full suite once at the end (in band; nothing else touching Atlas during the run).
7. 360 px + 1366 px check of every new screen.
8. Branch `slice/Sxx-…`, push branch + main; human Accept/Revise per slice; `plan.md` status + version when scope changes.
9. Keep failed attempts and revisions in `iterations.md`.

## 5. Open risks
- **Time:** ~55–65 h of work for ~2 days → strict order, scope cut on 26 Nov evening.
- **Regression:** dashboard, badges and breakdown touch screens already accepted → full suite + 360 px re-check in the final S17 re-run.
- **Demo stability:** every new feature must work live or be cut (finalprojectrequirement §2.4).
