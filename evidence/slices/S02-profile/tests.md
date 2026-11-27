# S02 — Test evidence

Planned by the AI (step 3), results at step 6. Automated: `server/tests/profiles.test.js` (Jest + Supertest, Atlas test DB). Raw output: `test-output/jest-verbose-2026-11-23.txt`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | AC-FR02-1 | Functional | Create profile with all fields; change availability and save | Both saves succeed; profile shows new availability | 200, 200; `GET /me` returns `['Tue-M','Sat-A']`; university FAST from the session | **Pass** |
| T02 | AC-FR02-2 | Negative | Send `university` or `email` in the update | 400; university and other fields unchanged | 400 with `field` = university / email; profile still FAST and old name | **Pass** |
| T03 | D-02 | Negative | Leave out each required field | 400 naming the field; nothing saved | 400 with correct `field` for all 5; `GET /me` still 404 | **Pass** |
| T04 | D-02 | Functional | Required fields only | Saved | 200; optional fields empty/null | **Pass** |
| T05 | D-03 | BVA — semester | 0, 1, 8, 9 | 400, ok, ok, 400 | 400, 200, 200, 400 | **Pass** |
| T06 | D-03 | BVA — name length | 1, 2, 60, 61 | 400, ok, ok, 400 | 400, 200, 200, 400 | **Pass** |
| T07 | D-03 | EP — contact number | valid / 10 digits / 12 digits / starts 04 / letters | ok, then 400 ×4 | 200, 400, 400, 400, 400 | **Pass** |
| T08 | D-03 | EP — option values | invalid gender, degree, interest, slot, study habit, area, sleep habit, smoking | 400 each | 400 each, `field` names the input | **Pass** |
| T09 | D-03 | BVA — roommate numbers | budget 999/1,000/200,000/200,001; cleanliness 0/1/5/6 | edges ok, outside 400 | as expected | **Pass** |
| T10 | Input | Functional | Duplicates in interests / slots | Stored once | Stored once, in option-list order | **Pass** |
| T11 | NFR-03 | Negative | No session; admin session | 401; 403 | 401 (GET and PUT); 403 for admin | **Pass** |
| T12 | FR-02 | Functional | Read own profile before creating | 404 → UI shows create form | 404 | **Pass** |
| T13 | NFR-03 | Functional | Read own profile | Own contact number; no email/password data | Contact number present; no `@` or "password" anywhere in the response | **Pass** |
| T14 | Options | Functional | `GET /api/profiles/options` | Lists from server config | genders, 7 days × 3 parts, areas, semesters 1–8 | **Pass** |
| T15 | NFR-04 / NFR-01 | Manual | Create and edit in the browser at 360 px and on a laptop; time it | Works on both; well under 10 min | **Loop 1: edit FAILED** ("University and university email cannot be changed") → Revise. Loops 2–4: edit, photo and new design re-tested by Aakash → works | **Pass** (loop 4) |
| T16 | AC-FR02-2 (regression for T15 bug) | Functional | Read own profile, change availability, save the returned object (with unchanged university and email) | Saved | 200; availability updated; university unchanged | **Pass** |
| T17 | BR-21 (readiness display) | Functional | Required fields only / full profile / no interests + no cleanliness | readiness all false / all true / friend false, study true, roommate false | as expected | **Pass** |

| T18 | D-12 revised (HD-28) | Functional | Upload PNG, read it back, replace it, remove it | photoUrl set (v=1, then v=2); same bytes served; after remove photoUrl null and photo 404 | as expected | **Pass** |
| T19 | HD-28 | BVA — photo size | exactly 200 KB / 200 KB + 1 byte | accepted / refused | 200 / 400 | **Pass** |
| T20 | HD-28 | EP — invalid photo | GIF type; "PNG" that is not a PNG; a URL instead of a data URL; missing | 400 each | 400 each | **Pass** |
| T21 | HD-28 | Negative | Photo before a profile exists; profile JSON after upload | 404; no photo bytes in profile JSON (< 2 KB) | as expected | **Pass** |
| T22 | NFR-03 | Negative | Photo routes without a session | 401 | 401 (GET and PUT) | **Pass** |

Extra automated checks (passing): phone number with spaces/dashes is normalised; a failed save leaves the previous profile unchanged (EC-02); two students each only see and change their own profile; a NUST student's profile gets university NUST.

**Run log:**
- 2026-11-23 — `npm test`: **77 passed / 77** (31 S01 regression + 46 S02).
- 2026-11-23 — `vite build`: OK. Restarted dev server; `/api/profiles/me` without a session → 401; `/profile` page served.

- 2026-11-23 — Loop 2 (after the fix + redesign): `npm test` **79 passed / 79**; `vite build` OK. File: `test-output/jest-verbose-loop2-2026-11-23.txt`.

**Team verification:** Aakash ran T15 in every loop: found the edit bug (loop 1), requested photo + palette (loop 2) and link removal (loop 3), accepted in loop 4.
