# S01 — Test evidence

Planned by the AI (step 3), results filled in at step 6. Automated tests: `server/tests/auth.test.js` (Jest + Supertest, Atlas test DB, mail boundary stubbed, fake clock). Raw output: `test-output/`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR01-1 | Functional | Register `x@isb.nu.edu.pk` + valid password, enter the emailed code | Account verified, signed in, redirected to profile creation | Verified; httpOnly cookie set; `/me` returns the user (university FAST) | **Pass** |
| T02 | AC-FR01-2 | Negative | Register `x@yahoo.com` | Refused, no code sent, message lists COMSATS, FAST, NUST | 400 + `supportedUniversities` [COMSATS, FAST, NUST]; 0 emails sent | **Pass** |
| T03 | BR-01 | EP — exact allowed ending | `x@nu.edu.pk` (also COMSATS, NUST endings) | Accepted | 201 for `nu.edu.pk`, `isbstudent.comsats.edu.pk`, `seecs.edu.pk` | **Pass** |
| T04 | BR-01 | EP — subdomain of allowed ending | `x@isb.nu.edu.pk` | Accepted | 201 | **Pass** |
| T05 | BR-01 | EP — look-alike domain | `x@fakenu.edu.pk`, `x@nu.edu.pk.evil.com` | Refused | 400 for both | **Pass** |
| T06 | Input | EP — malformed email | `abc`, `a@`, empty, spaces | Refused with a validation message | 400 for all four | **Pass** |
| T07 | EC-01 | Negative | Wrong code | Stays unverified, attempts left shown | 400, `attemptsLeft` 4; sign-in refused 403 | **Pass** |
| T08 | EC-01 | BVA — attempts | 4th wrong; 5th wrong; correct code after 5 wrong | 4th allowed; 5th locks; correct code refused | 4th → 400 (1 left); 5th → 429; correct code → 429 | **Pass** |
| T09 | EC-01 | BVA — expiry | Correct code at exactly 10:00 / at 10:01 | Accepted / refused | 10:00 → 200; 10:01 → 410 | **Pass** |
| T10 | EC-01 | BVA — resend wait | Resend at 59 s / at 60 s | Refused / new code sent, old code invalid | 59 s → 429 (`secondsLeft` 1); 60 s → 200; old code 400; new code 200 | **Pass** |
| T11 | D-07 | Negative | Register an already verified email; register the admin email | Refused "account already exists" | 409 for both | **Pass** |
| T12 | BR-15 | Negative | Register an email on the removed-emails list | Refused | 403; no email sent | **Pass** |
| T13 | Input | BVA — password length | 7 chars / 8 chars | Refused / accepted | 7 → 400; 8 → 201 (confirm-mismatch is checked in the UI) | **Pass** |
| T14 | D-14 | Functional | Verified student signs in | httpOnly cookie, `/me` returns user | 200; cookie `HttpOnly; SameSite=Strict`; no `passwordHash` in body | **Pass** |
| T15 | D-14 | Negative | Wrong password; unknown email; unverified account | Refused | 401; 401; 403 + `needsVerification` | **Pass** |
| T16 | NFR-03 | Negative | Protected route with no cookie / tampered cookie | 401 | 401 for both | **Pass** |
| T17 | D-07 | Functional | Admin signs in with `.env` credentials | Signed in as admin | 200, role admin (also confirmed on the real dev server) | **Pass** |
| T18 | D-14 | Functional | Sign out | Cookie cleared; `/me` → 401 | 204, then 401 | **Pass** |
| T19 | Real email | Manual | Register with a team member's Gmail (dev only) through the UI | Code arrives within ~1 min; verification works; lands on profile page | Aakash registered with his own Gmail through the UI: code arrived, verification worked, landed on the Welcome page as a verified student (FAST); sign-out/sign-in worked. Screenshot: `test-output/T19-manual-welcome-after-verify.png` | **Pass** |

Extra automated checks beyond the plan (also passing): case-insensitive email; a new code resets the attempt counter after a lock-out; code must be 6 digits; mail failure → 502 with a resend hint, and resend works afterwards; an unverified email can re-register after the 60 s wait with a new password (S01 review decision).

**Run log:**
- 2026-11-23 — `npm test` (server): **31 passed / 31**, ~29 s. Files: `test-output/jest-run-2026-11-23.txt`, `test-output/jest-verbose-2026-11-23.txt`.
- 2026-11-23 — `vite build` (client): built without errors.
- 2026-11-23 — Smoke test on the real dev server (Atlas `verified_student_platform`, real Gmail): `/me` without cookie 401; yahoo.com refused 400; admin sign-in 200; register to the project Gmail 201 (email sent); React app served on :4000.

**Team verification:** Aakash ran T19 manually on 23 Nov 2026 and confirmed "everything working fine". All 19 planned tests pass.
