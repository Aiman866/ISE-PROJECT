# S19 — Test evidence

Planned by the AI (step 3). Automated: `server/tests/manage-connections.test.js`. Raw output: `test-output/jest-verbose-2026-11-23.txt`.

| # | Slice / Requirement | Test type | Input / Condition | Expected result | Actual result | Pass / Fail |
|---|---|---|---|---|---|---|
| T01 | D-20 | Functional / Negative | Ayesha blocks Bilal; Carol blocks Ayesha | Ayesha's list = Bilal only (name + university), no contact/photo/email; Bilal's list empty | as expected | **Pass** |
| T02 | D-20 | Functional | Connected → block → unblock | Visible again (profile + matches); no contact (Connection not restored); new request possible; list empty | as expected | **Pass** |
| T03 | D-20 | Functional | Block → unblock → block again | Hidden again | as expected | **Pass** |
| T04 | D-20 | Negative / Functional | Blocked party tries to unblock; mutual blocks, one unblocks | 404; still hidden until both unblock | as expected | **Pass** |
| T05 | D-21 | Functional | Friend + study-partner Connections; remove friend, then study partner (other side) | Friend gone, study partner stays, contact still visible; after both removed: no contact, list empty; new request possible | as expected | **Pass** |
| T06 | S19-6 | Negative | Unblock not-blocked / malformed id; remove non-existent connection, bad category, malformed id; notifications | 404; 404; 404; 400; 404; none sent | as expected | **Pass** |
| T07 | Access | Negative | Signed out | 401 ×3 | as expected | **Pass** |
| T08 | Manual | Manual | Browser: Connections → Blocked tab → Unblock; Remove on a connection (Connections page and profile); block again from a profile | Works with inline confirmations | Aakash blocked a demo student (notice shown on Matches) and accepted | **Pass** |

**Run log:**
- 2026-11-23 — `npm test`: **188 passed / 188** (8 new). Client build OK.
- 2026-11-23 — Dev server: Omer's blocked list showed "Fatima Zahid (NUST)"; unblock 200; Fatima can see Omer's profile again (200); list empty.

**Team verification:** Aakash reviewed and accepted on 23 Nov 2026.
