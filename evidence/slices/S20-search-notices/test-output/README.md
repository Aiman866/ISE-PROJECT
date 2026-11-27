# About the saved Jest output in this folder

The `jest-verbose-*.txt` file here was meant to contain one line per test, but the filter used to
create it never matched on this Windows machine (Jest prints different symbols when its output is
redirected), so it only holds the summary line. This was noticed on 23 Nov 2026 during S20.

**Per-test evidence:** [`evidence/test-runs/2026-11-23-full-suite-after-S20.md`](../../../test-runs/2026-11-23-full-suite-after-S20.md) — generated
from Jest's JSON report with `npm run test:report`. It lists every test of every slice by its ID
(this slice's tests are under its test file). The results in `tests.md` were taken from the live
test runs and match that report.
