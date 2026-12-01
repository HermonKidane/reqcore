# k6 load baseline (sandbox)

Second layer of the two-layer testing rule (Hermon 2026-10-14): run `e2e/load/baseline.js` through the SSH tunnel
before anything folds into `main`, and compare with the latest row here. Add a row per run that matters (a new
baseline after a confirmed change, or a regression you want on record). Thresholds in the script = 1.5 × the
current baseline p95 — raise or lower them when you add a row.

Scenario: 60 candidates + 3 jobs in a throwaway org; each virtual user loops jobs list → candidates list →
candidate search → one job → dashboard HTML, 1 s think time, own X-Real-IP per user; 10 / 25 / 50 / 100 users
held 60 s each. Sandbox = one Node process in Docker on VM1, hit directly on port 3100 (nginx + rate limiter
bypassed). Figures are p95 response time per level.

| Date | reqcore commit | 10 users | 25 users | 50 users | 100 users | Errors | Total req/s | Notes |
|---|---|---|---|---|---|---|---|---|
| 2026-10-11 | `3447b30` | 0.15 s | 0.4 s | 0.8 s | 1.8 s | 0 | ~115 ceiling | ad-hoc `loadtest.mjs`, not committed |
| 2026-10-14 | `59f8bd6` | 0.10 s | 0.21 s | 0.75 s | 1.58 s | 0 of 20 795 | 75 (with think time) | first committed baseline; k6 v2.3.0 on the iMac |
| 2026-11-06 | `72326ba` (slice 1 branch) | 0.15 s | 0.20 s | 0.85 s | 2.52 s | 0 of 21 776 | 80 (with think time) | Session W slice 1: one more read per loop (`GET /api/tasks`, the dashboard card); all thresholds pass; 100-user p95 up from 1.6 s, within the 2.7 s threshold — watch it on the next row |
| 2026-11-06 | `b3fb17c` (slice 1b) | 0.13 s | 0.27 s | 0.69 s | 2.24 s | 0 of 22374 | 80 (with think time) | Person on every task; same loop as the row above; all thresholds pass |
| 2026-11-25 | `7fa8742` (add-candidate 2.0) | 0.14 s | 0.25 s | 0.78 s | 2.46 s | 0 of 21892 | 80 (with think time) | Add Candidate 2.0 + migrations 0020/0021 (8 more candidate columns); same loop; all thresholds pass |
| 2026-12-01 | `09c941c` (session-check fix) | 0.16 s | 0.46 s | 1.53 s | 3.45 s | 0 of 16466 | 60 (with think time) | **Baseline reset.** Rows above are too fast from 25 users up: after about 150 dashboard loads the session check was rate-limited and the dashboard request was redirected to the lighter sign-in page. Now the real dashboard is rendered every time and the test fails on a redirect. New rails 0.3 / 0.9 / 2.2 / 5.3 s |

Reading it: ~25 recruiters hammering the app non-stop still see every page under a quarter of a second; 100
non-stop users ≈ several hundred real recruiters, and the slowest pages reach 3.5 s (real figure since the
2026-12-01 reset; the 1.6 s quoted before was measured partly on the sign-in page). One Node process is the
ceiling — scale by adding app containers before tuning code.
