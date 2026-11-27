# Slice S23 — Landing page (wave 2, feature #1)

| Field | Value |
|---|---|
| Slice ID | S23 |
| Requirement(s) | NFR-04 (360 px + laptop), NFR-03 (no data to signed-out visitors), FR-01 (entry to registration); new PRD entry **D-25** |
| Lead member | Aakash Ijaz (provisional, HD-42) |
| plan.md version at start | v17 |
| Git branch | `slice/S23-landing-page` |
| Status | **Accepted & integrated** (batch review 25 Nov 2026, HD-49) |

## Step 1 — Select slice
First slice of wave 2 (plan v17 order, HD-43/HD-44). No open decision blocks it. Today a signed-out visitor at `/` is sent straight to the sign-in form, so nothing explains what the platform is or why it is safe.

## Step 2 — Load context
- PRD §1–4 (product, goals G1–G7, non-goals NG1–NG7), §6 glossary, NFR-03, NFR-04, FR-01.
- AGENTS.md §6 ("Do not add public routes beyond those required by the PRD without human approval"), §11 (no new library), §13 (no business rules in the client).
- Existing client: `App.jsx` (`HomeRedirect`), `components/AuthLayout.jsx` (hero copy), `TopBar.jsx`, `Icon.jsx`, `styles.css` tokens.
- Wave 2 review: `../../stage2-validate-plan/wave2-feature-review-2026-11-25.md` row #1.

### Design decisions (AI; human review at step 7)
1. **Client-only page** at `/` for signed-out visitors; signed-in users still go to their home (`homePathFor`). **No new API route and no live numbers** (a public statistics endpoint would be a new public route — not approved).
2. Sections: hero (headline, two calls to action, an illustrative match card clearly labelled "Example"), the three universities (plain names, no logos — never imitate a university's branding), what you can do (6 features), how it works (3 steps), safety promise (verified emails, contact only after acceptance, block/report, no money handled — NG4), final call to action.
3. Guest top bar gets "Sign in" and "Create account" links (today it is empty for guests).
4. Plain CSS with the existing tokens; entrance animation only when the user has not asked for reduced motion.
5. Copy states only what the product actually does (no invented user counts or testimonials).

## Step 3 — Acceptance criteria & planned checks
| # | Criterion |
|---|---|
| S23-1 | Signed-out visitor at `/` (or any unknown path) sees the landing page; "Create account" → `/register`, "Sign in" → `/login`. |
| S23-2 | Signed-in student at `/` still lands on their home page; admin on `/admin`. |
| S23-3 | No request to any API except the existing `GET /api/auth/me` session check. |
| S23-4 | No horizontal scroll at 360 px and 1366 px; readable on both. |
| S23-5 | Claims on the page match the PRD (three universities only, no fares/payments, no chat). |
| S23-6 | Regression: client build passes; server untouched (full suite unaffected). |

### Gate 1 — PASS (25 Nov 2026)

## Step 4 — Mode
AFK: client-only, low risk; the team reviews the look at step 7.

## Step 5 — AI implementation
- `client/src/pages/LandingPage.jsx` (new): hero with two calls to action and an "Example" match card, three universities, six features, three steps, safety promise, final call to action. Static arrays only.
- `client/src/App.jsx`: new `Home` route at `/` (guest → landing page, signed-in → home); unknown paths now go to `/` instead of `/login`.
- `client/src/components/TopBar.jsx`: guests see "Sign in" and "Create account" (hidden while the session check is loading, so signed-in users never see them flash).
- `client/src/styles.css`: section "Landing page (S23)" with the existing tokens; entrance animation only under `prefers-reduced-motion: no-preference`.
- PRD v1.9 **D-25**; context-change log row.

## Step 6 — Checks
See `tests.md`. Client build OK; 360 px run 1 found horizontal scroll on `/` (decorative glow behind the example card) → fixed → all pages OK at 360 px and 1366 px. Only `GET /api/auth/me` is called. Signed-in account opening `/` went to `/profile`. Server untouched.

### Gate 2 — Functional verification: PASS (S23-1 … S23-5)
### Gate 3 — Architecture: PASS — client only; no API route, no library, no business rule; claims match PRD (three universities, no payments, contact after acceptance).
### Gate 4 — Regression: PASS — client build; existing guest pages `/login`, `/register` unchanged at both widths; server code untouched (full suite unaffected).

## Step 7 — Human review
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| | | | |

## Revise loop 1 (25 Nov 2026, HD-46)
**Human review:** "the landing page is looking like too much [childish] … make the landing page like professional developers and 3d animation like and well established and add the sections 3-4 like home about etc … search the google and add the pictures of high qualities … make a detail plan then build" (verbatim in `../../ai-sessions/2026-11-25_S17_final-validation-session.md`). Decision: **Revise**.

**Plan given before building:** sticky glass navigation (Home · About · Features · How it works · Safety · FAQ); hero with a CSS-only 3D scene (laptop + phone mockups of real screens, floating cards, mouse tilt, aurora background, perspective grid floor); scrolling marquee; About with a photo collage and three honest facts; bento feature grid with live-looking mini previews; photo showcase rows; How it works with a connecting line; Safety panel with a 3D shield; FAQ accordion; photo call-to-action band; four-column footer with photo credits. Rules kept: no new library, static (no data, no public API), no university logos, no invented numbers or testimonials, reduced motion respected.

**Photos:** searched Unsplash (free licence) rather than taking arbitrary Google images (copyright). Downloaded 6 at 1600 px; one (`VTvGgojqlyo`) turned out to be paid Unsplash+ (HTTP 403) and was dropped. Used: Vitaly Gariev (students around a laptop ×2, flat viewing), Christian Lue (car ride), Brelyn Bashrum (campus) — credited in the footer. Files: `client/public/landing/`.

**Iterations while checking in the browser:** (1) the phone mockup hid the score column of the laptop → moved lower/right; (2) "86%" overlapped the bars in the feature preview → more padding; (3) the bento grid had an empty slot → added a real feature tile (roommate groups, S35); (4) the step connector line showed through the cards → cards made opaque; (5) on phones the floating card overlapped the text → extra top spacing. Re-check: no horizontal scroll at 360/390/768/1366 px (decorative glows are clipped); signed-in users still go to /home; the global top bar is hidden only on the landing page for guests.

Screenshots: `test-output/v2-*.jpg/png` (first version kept as `landing-*.jpg/png`).

| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 1 | **Revise** | Aakash Ijaz | First version looked childish; wants a professional, 3D-style, multi-section page with real photos (HD-46). |
| 2 | | | |

## Revise loop 2 (25 Nov 2026, HD-47) — real campus photos, more scroll and 3D
**Human request:** real photos of NUST, FAST and COMSATS (pointing at nu.edu.pk and islamabad.comsats.edu.pk), used accurately across the website, plus scrolling effects and 3D effects.

**Licensing decision (AI, explained to the human):** the universities' own website photos are their copyright and the repository is public, so the AI used **Wikimedia Commons** photos of the same Islamabad campuses (CC BY-SA / public domain), credited in the footer and in `client/public/landing/CREDITS.md`, with a "not affiliated with or endorsed by" line. Network note: `commons.wikimedia.org` does not resolve on this network; file data came through the en.wikipedia.org API and files from `upload.wikimedia.org` (standard thumbnail size, throttled after an HTTP 429).

**Accuracy check (each photo viewed):** rejected "NUST admin and ceremonial hall" (NUST *Zimbabwe*, same acronym) and "Lush green campus – COMSATS" (a small regional campus, not Islamabad); dropped a hills-only NUST photo. Kept: NUST H-12 skyline + NUST lake; FAST Islamabad gardens + lawn tree; COMSATS Islamabad lawn + blocks with the Margalla Hills. All resized to 1400 px (87–252 KB) with Windows' built-in imaging (no new library).

**Used across the site:** landing "Campuses" section (3D tilt cards with moving glare, staggered), NUST lake behind the final call to action (replaces the earlier non-Pakistani campus photo), sign-in/register/verify left panel (campus photos cross-fading), profile header banner = the student's own campus with its location tag (`components/campuses.js` maps COMSATS/FAST/NUST — the university always comes from the server).

**Scroll and 3D:** gradient scroll-progress bar; parallax on the About collage, showcase photos and final band (one passive scroll listener + requestAnimationFrame); scroll-linked 3D: the hero scene tilts back and fades as you scroll, section titles flip in (`animation-timeline`, latest Chrome — the PRD's browser); everything off under reduced motion.

**Fixes found while checking:** final band and auth overlays too dark (photos invisible) → lightened; profile name hidden behind the new banner (stacking) → header body above the banner + space below the photo. Width check: /, /register, /login at 360/768/1366 and /profile, /home, /students/:id at 360/1366 — no horizontal scroll. Screenshots `test-output/v3-*`.

| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 2 | **Revise** | Aakash Ijaz | Wanted real campus photos used across the site and more scroll/3D effects (HD-47). |
| 3 | | | |

## Revise loop 3 (25 Nov 2026, HD-48) — engagement, honest marketing, more scroll/3D
**Human request:** make the landing page the best possible first impression, with more content, marketing techniques, banners and timers, more scroll and 3D effects, so visitors sign up.

**Ethics line (AI, explained to the human):** no fake urgency or social proof — no countdowns to invented deadlines, no "only n left", no invented user numbers or testimonials. Every number shown is true for the project: 341 automated tests (`evidence/test-runs/2026-11-25-full-suite-S17-final.md`, **to be updated after the wave-2 test phase**), 50/50 PRD acceptance criteria named by tests, 9 modules, 0 stored scores. The timer is labelled "Sped-up example of a typical sign-up".

**Added (`client/src/pages/landing/LandingExtras.jsx`):** dismissible announcement bar (remembered in localStorage, wrapped in try/catch); rotating "Looking for a …" word; "What are you looking for today?" tabs with per-need steps, example card and call to action; Group chats vs Verified Student Platform comparison table; "One day, five small wins" timeline (horizontal on laptops, vertical on phones, line drawn by scroll); 3D rotating ring of 8 feature cards (pauses on hover; list kept for screen readers); "Built like real software" with count-up counters, the Match Score formula and engineering facts; "Built by students, for students" team section; setup timer in the final call to action; floating "Join now" bar after the hero.

**Defect found and fixed (affects the whole app):** the S29 page fade kept a CSS transform on the page wrapper (`animation-fill-mode: both`), so every `position: fixed` element inside pages was positioned relative to the page instead of the screen — the floating bar and the scroll progress bar never appeared. Changed to `backwards` (no transform left after the fade). Also: ring cut off at the bottom → stage height and radius adjusted; timer note moved onto its own line.

**Checks:** /, /register at 360/390/768/1366 px — no horizontal scroll; phone screenshots of the tabs and the vertical timeline; screenshots `test-output/v4-*`.

| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 3 | **Revise** | Aakash Ijaz | Wanted a more engaging, marketing-led landing page with more scroll/3D (HD-48). |
| 4 | | | |

## Revise loop 4 (25 Nov 2026) — trims requested by the human
- Removed the "Built by students, for students" team section (and its unused code).
- Removed the long credits/disclaimer paragraph from the footer. Because four campus photos are CC BY-SA (attribution required where the photo is shown), the credits are kept as a small collapsed **"Photo credits"** link at the bottom of the footer; the full list also stays in `client/public/landing/CREDITS.md`.
- Checked in the browser: no team section, no disclaimer text, collapsed "Photo credits" present; build OK.

## Test phase (25 Nov 2026, HD-45 → HD-49)
Client-only: browser checks per loop (360/390/768/1366 px, no data calls) — see loops 1–4 above.
First run of the new file: 23/27 — all 4 failures were the same **test mistake** (one-letter student names, correctly refused by profile validation); after renaming: **27/27**. Full regression: `../../test-runs/2026-11-25-full-suite-wave2.md`.

## Final decision
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 5 | **Accept** | Aakash Ijaz | "its accept from myside everything ok" (HD-49) after revise loops 1–4. |

## Step 8 — Integration
On `main` (merged during the build, fast mode); accepted 25 Nov 2026.

## Step 9 — Context updates
`plan.md` → **v20** (v19 saved in plan-history).

## Revise loop 5 (25 Nov 2026, HD-50 requested) — 3D interaction from the team's playbook
**Human request:** make the landing page 3D-interactive using the team's own motion playbook (`3D_INTERACTION_PLAYBOOK.md`, `fx.jsx`, `scroll-utils.js`, `three/HeroScene.jsx`, `three/ParticleMorph.jsx` from another of the team's projects) — techniques only, our own brand and content.
**Libraries:** the playbook needs `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing` and `lenis` — new libraries need explicit human approval (AGENTS §11). The AI's install command was **blocked by the session's safety check**; the AI did not work around it. Waiting for the human to install (or approve) them.
**Built now without new libraries:** interactive line field behind the hero (2D canvas: lines drift, turn away from the cursor, ripple on click; full-width; stops when off-screen; off for reduced motion) and a split-reveal headline (CSS). Fixes while checking: missing spaces between headline words (space inside a clipped inline-block) and the line field painting behind the page background (hero made its own stacking layer). Screenshot `test-output/v5-line-field.jpg`.
**Planned once installed:** WebGL glass hero object + orbit rings + stars/sparkles + bloom (mouse- and scroll-reactive), a pinned GPU particle morph (sphere "one community" → three clusters "three campuses" → network "matched by compatibility" → ring "connected safely" → dive), Lenis smooth scroll on the landing page only; lazy-loaded, unmounted off-screen, lighter on phones, off for reduced motion.

## Revise loop 6 (25 Nov 2026) — human feedback
**Human:** footer links "fill with color and can't read text" on hover; wants a scroll effect where "the first section sticks and the second comes over it", in some places, not everywhere.
**Cause of the hover bug:** the global `button:hover` rule paints the teal button fill; the footer rule only changed text colour, so the fill showed behind teal text. The nav logo button had the same bug. Fixed with an explicit `background: none` on hover.
**Sticky stack:** the two-row photo showcase became four pinned panels (Matches, Rooms, Rides, Bills). Each pins under the nav and the next slides over it, while the covered one shrinks 8 % and dims (CSS `position: sticky` + one rAF scroll handler writing `--cover`; no library). Copy describes only real features. Reduced motion: no scaling or dimming. Checked at 1366 px and 390 px (no horizontal overflow); cards shortened so the floating join bar doesn't cover the text. Screenshot `test-output/v6-stack-desktop.jpg`.

## Revise loop 7 (25 Nov 2026) — human feedback
**Human:** the top marketing bar "goes after some time, it should not", and drop its ✕; add a first-scroll "wow" intro before the hero, "like a taxi app: the taxi comes from left to right, then on scroll it zooms into the wheels, then the first page comes"; suggested a student chatting video from Google.
**Decisions:** (1) Announcement bar and nav are now one sticky top bar, always visible; ✕ and its localStorage removed; shorter text on phones. The measured bar height (`--lp-top`) positions all pinned sections. (2) No video from Google: such clips are usually copyrighted, so an **original CSS/SVG scene** instead (no library, no download). **Intro (`IntroScene.jsx`, pinned 330svh):** on load six students walk in from the left over a dim NUST campus photo and their messages pop up (ride, roommate, study group). Scroll: the title lifts, matched pairs are linked with example scores, the others fade, a phone rises, and the camera zooms through its 91 % screen and fades into the hero. Names and scores are labelled in code as illustrative UI examples.
**Defects found while checking:** link lines rendered dashed (`pathLength` ignored with non-scaling stroke → pixel dash length); the hero stayed at 30 % opacity because an earlier scroll-timeline effect measured from the page top (now tied to the hero leaving the screen with `view()`); bubbles overlapped at 360 px (3 of 6 shown on phones). Checked at 1366 px, 390 px and 360 px with no horizontal overflow. Screenshots `test-output/v7-*`.

## Revise loop 8 (25 Nov 2026) — human feedback
**Human:** after the zoom into the phone "there is something empty and it looks fake"; the zoom should open straight into the first page covering everything; that page should stay pinned while effects play; the campuses should "take more area" and scroll sideways to FAST and NUST before the next section; "every scroll gives me a wow factor with new taste".
**Cause of the empty screen:** the intro faded to a blank veil and its pinned stage then scrolled away before the hero arrived.
**Built (no new libraries):** (1) The hero now lives inside the intro's pinned stage: the zoomed phone screen expands (clip-path) into the full hero, which stays pinned; its 3D preview turns in, splits into layers and closes; the headline replays its split reveal each time the screen opens. (2) `CampusRail.jsx`: the campus section slides up over the receding hero (rounded card, dimmed), pins, and vertical scroll drives a horizontal track intro → COMSATS → FAST → NUST → outro with 3D-turning cards, photo drift, ghost text and a progress bar. (3) A different scroll-scrubbed effect per later section (CSS scroll-driven animations, rewinds on scroll-up): need picker rises from the floor, about photos swing in + text curtain, feature tiles assemble from scattered 3D positions, the feature ring turns with scroll, day timeline cards flip in turn, how-it-works cards are dealt, comparison rows wipe in, the shield spins into place, stats zoom out of the screen and the formula types itself, FAQ slides from alternating sides, the final photo card opens to full width. Reduced motion: no pinning, normal layout.
**Defects found while checking:** headline invisible after the restructure (keyframes had no end state, so it animated hidden → hidden); empty frame while the screen opened (hero content now enters earlier); dim rail outro; local server had stopped (restarted). Checked at 1366 px (scripted positions and real wheel scrolling, nav "Home"/"Campuses" jumps, no console errors) and at 360 px (no horizontal overflow). Screenshots `test-output/v8-*`.

## Final decision (loops 5–8)
| Loop | Decision | Reviewer | Reason |
|---|---|---|---|
| 9 | **Accept** | Aakash Ijaz | "ok accept" (HD-50) after loops 5–8; earlier feedback: "best u did that", "u make it some cool now, i like it". |
