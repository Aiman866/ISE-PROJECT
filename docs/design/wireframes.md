# UI Wireframes (Stage 3 artefact — the team may review and request changes)

Simple, mobile-first (360 px), centred card on laptop (NFR-04). Plain CSS, no UI library.

## S01 — Register, verify, sign in

### 1. Register  (`/register`)
```
┌──────────────────────────────┐
│  Verified Student Platform   │
│  For COMSATS · FAST · NUST   │
│                              │
│  University email            │
│  [ i22xxxx@isb.nu.edu.pk   ] │
│  Password (min 8)            │
│  [ ••••••••                ] │
│  Confirm password            │
│  [ ••••••••                ] │
│                              │
│  [      Send code       ]    │
│                              │
│  Already verified? Sign in   │
└──────────────────────────────┘
 Error example: "Only COMSATS, FAST and NUST
 university emails can register."
```

### 2. Verify  (`/verify`)
```
┌──────────────────────────────┐
│  Check your email            │
│  We sent a 6-digit code to   │
│  i22xxxx@isb.nu.edu.pk       │
│                              │
│  Code  [ _ _ _ _ _ _ ]       │
│  [        Verify        ]    │
│                              │
│  Resend code (in 45 s)       │
└──────────────────────────────┘
 Errors: "Wrong code — 3 attempts left"
         "Code expired — request a new code"
```
On success → signed in → **Profile creation** page (placeholder until S02).

### 3. Sign in  (`/login`)
```
┌──────────────────────────────┐
│  Sign in                     │
│  Email     [              ]  │
│  Password  [              ]  │
│  [       Sign in        ]    │
│                              │
│  New here? Register          │
└──────────────────────────────┘
```
Admin uses the same page and lands on an admin home placeholder (until S07).

### 4. Top bar (after sign-in)
```
[ Verified Student Platform ]        i22xxxx ✔ verified  [Sign out]
```

## S02 — My profile (`/profile`)
One page: if the student has no profile yet it opens in **create** mode (this is where verification lands), otherwise it shows the profile with an **Edit** button. Dropdown values come from the server.

```
┌────────────────────────────────────┐
│ My profile                         │
│ ── Basics (required) ───────────── │
│ University  FAST            🔒     │
│ Email       i22xxxx@nu.edu.pk 🔒   │
│ Full name   [                  ]   │
│ Gender      ( ) Female ( ) Male    │
│ Degree      [ BSSE          ▾ ]    │
│ Semester    [ 3 ▾ ]                │
│ ── Contact (required) ──────────── │
│ Phone / WhatsApp [ 03xxxxxxxxx ]   │
│ ⓘ Only shown to students after     │
│   you both accept a request.       │
│ ── Friends & study (optional) ──── │
│ Interests  [Coding][Cricket][Music]│
│            [Hiking][Art] … (chips) │
│ Study habit [ Group study ▾ ]      │
│ Availability   M  A  E             │
│   Mon          ☐  ☐  ☑             │
│   Tue          ☐  ☐  ☑   … Sun     │
│ ── Roommate (optional) ─────────── │
│ Budget (PKR/month) [ 15000 ]       │
│ Preferred area     [ H-12 ▾ ]      │
│ Cleanliness  1 ○ ○ ● ○ ○ 5         │
│ Sleep        ( ) Early (●) Flexible ( ) Late │
│ Smoking      ( ) Yes (●) No        │
│                                    │
│ [        Save profile        ]     │
└────────────────────────────────────┘
```
On a 360 px phone the sections stack; the availability grid stays 3 columns wide. A hint under each optional section says which match category needs it ("Fill this to appear in roommate matches").

**Top bar** gains a "My profile" link for students.

### S02 loop 2 — revised look (HD-28, HD-29)
- Palette: deep teal `#0f766e` (primary), ink `#0b2f2c` (hero panels with a subtle dot texture), neutral greys; solid colours, no rainbow gradients; Inter font; line icons instead of emoji.
- Profile header: dark banner, large round avatar (photo or initials) with a camera button to add/change the photo, "Remove photo" link, badges (Verified student · university · degree/semester), "Edit profile".
- Readiness row: three cards (Friends · Study partners · Roommates) — "Visible in matches" or "Add details to appear".

## S03 — Find matches (`/matches`)
```
┌──────────────────────────────────────────────┐
│ Find your match                               │
│ [ Friends ] [ Study partners ] [ Roommates* ] │  *S04
│ Degree [ Any ▾ ]  Semester [ Any ▾ ]          │
├──────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────┐ │
│ │ (photo) Daniyal Ahmed        ┌────────┐  │ │
│ │         FAST · BSSE · Sem 3  │  86%   │  │ │
│ │         ✔ verified           │ match  │  │ │
│ │ Shared: Coding · Music · Hiking         │ │
│ │ Free together: Mon eve · Wed eve        │ │
│ │                        [ View profile ] │ │
│ └──────────────────────────────────────────┘ │
│ … next card …                                │
└──────────────────────────────────────────────┘
```
- Score shown as a ring/pill coloured by strength (≥80 strong, 50–79 good, <50 low) — display only; the number comes from the server.
- If the searcher is missing fields: an empty-state card "Complete your profile to see friend matches — missing: Interests" with a button to the profile.
- Empty result: "No matches yet with these filters."
- Top bar gets a **Matches** link.

## S03 — Student profile (`/students/:userId`)
Same hero as My profile (photo/initials, name, badges) without the Edit and camera buttons; sections: About (degree, semester), Interests, Study habit, Free time. No contact section (that appears only after a Connection, S05). Missing profile → card "This profile is no longer available" + back link.

## S04 — Roommates tab
```
[ Friends ] [ Study partners ] [ Roommates ]
Degree [Any ▾]  Semester [Any ▾]   [■ Same gender only]   ← toggle, roommate tab only
┌───────────────────────────────────────────┐
│ (photo) Farah Shah              ┌─────┐   │
│         NUST · BSCS · Sem 5     │ 90% │   │
│ PKR 12,000/mo · H-12 · Tidy 5/5 │Strong│  │
│ Early sleeper · Non-smoker      └─────┘   │
│                         [View profile]    │
└───────────────────────────────────────────┘
```

## S05 — Connect button (on a student's profile)
```
[ Connect ▾ ]  → Friend · Study partner · Roommate
After sending:  "Friend request sent"  [Withdraw]
Incoming:       "Wants to connect as friend"  [Accept] [Reject]
Connected:      ✔ Friends   — Contact section now shows the phone / WhatsApp number
```

## S05 — Connections page (`/connections`)
```
[ Connections (4) ] [ Requests (2) ] [ Sent (1) ]
┌───────────────────────────────────────────┐
│ (photo) Daniyal Ahmed · FAST · BSSE       │
│ ✔ Friend  ✔ Study partner                 │
│ 📞 0300 1234567   [WhatsApp]   [Profile]  │
└───────────────────────────────────────────┘
Requests tab: card with [Accept] [Reject];  Sent tab: card with [Withdraw]
```

## S05 — Notifications (bell in the top bar)
Bell icon with a count badge → `/notifications`: list of cards (text, time ago, "Open"), [Clear all].

## S06 — Safety card (bottom of another student's profile)
```
┌ Safety ─────────────────────────────────────┐
│ Something wrong? Your report is anonymous.   │
│ [ Report ]   [ Block ]                       │
└──────────────────────────────────────────────┘
Report → reason box (10–500 chars) + ☐ "Also block this student" → [Send report]
Block  → "Block Bilal? You will stop seeing each other, pending requests are cancelled
          and your connection is removed. This cannot be undone." [Cancel] [Block]
```
After blocking: back to Matches with a notice "You blocked this student."

> **S07–S22 screens added 25 Nov 2026** (S17 consistency pass) — describes the screens as built.

## S07 / S22 — Admin (`/admin`)
Tabs: **Overview | Students | Reports | Ride disputes | Email endings**.
- Overview: 4 large numbers (verified students, connections, rides, open reports) + sections per area.
- Students: search box (name/email) → numbered cards with status and per-student counts, 10 per page.
- Reports: card per report (reason, reporter + reported for the admin only) → [Dismiss] [Remove account] with inline confirmation.
- Email endings: list + add form (ending, university).

## S08 — Rooms (`/rooms`)
Tabs **Find a room | My listing**. Find: budget, area, "Same gender only" (one column on phones — S17 fix) → numbered listing cards: PKR/month, area · places · move-in, Match Score badge or "Match Score not available", lister mini-profile, [Request as roommate]. My listing: create/edit form, [Mark filled] [Delete] with inline confirmation.

## S10–S16 — Rides (`/rides`, `/rides/:id`)
Tabs **Find a ride | My rides | My seats**. Find: destination, date, same gender → ride cards (from → to, time PKT, free seats, owner rating "New – n ratings" or ★ average) → [Request seat]. My rides: offer form, requests with "No-shows: n" → [Accept] [Reject], [Cancel ride]. After departure: "Did this ride happen?" (owner: Rode / No-show; rider: I rode / I did not ride / Owner did not show) for 48 h; then rating stars 1–5 with one correction; owner can challenge a rating (two grounds).

## S12 — Bills (`/expenses`)
Summary strip: you owe / owed to you / settled. Bill cards with each share and [Mark paid] (payer only); edit/delete while unlocked. Form: title, total, date, connection chips, Equal / Custom with a running sum.

## S13 — Delete account (profile page)
Danger card → password field → [Delete my account] → signed out.

## S19 — Connections page additions
Each connection row → [Remove] per category; **Blocked** tab with [Unblock].

## S20 / S21 — Matches additions
Search box (name), ✕ on notices, numbered circles on cards, large pager "Showing 1–10 of N".

## S23 — Landing page (`/`, signed out)
Top bar: logo · [Sign in] [Create account]. Hero: pill "For verified students in Islamabad", headline, lead, [Create your account] [Sign in], note "University email required"; beside it (below on phones) an **Example** match card (86 %, reasons, lock line). Then: 3 university chips · 6 feature cards (2 columns ≥700 px, 3 ≥960 px) · How it works (3 numbered steps) · Safety promise box · final call to action · footer.
