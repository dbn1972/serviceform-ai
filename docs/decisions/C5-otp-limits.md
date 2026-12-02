# C5 — Production OTP rate limits

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted production caps: **resend ≥60s**, **5 verify attempts / mobile / 15 min**, **10 sends / mobile / hour**, **60 requests / IP / hour** (tunable). Lab may stay looser.  
Related: UAT A10, CMP-004, citizen identity BFF.

## Decision record

| # | Decision |
|---|----------|
| C5-1 | Production resend gap **60 seconds**. |
| C5-2 | Production challenge cap **10 / mobile / rolling hour**. |
| C5-3 | Single mobile channel today; tenant overlay later. |
| C5-4 | API detail codes remain authoritative; BFF copy may map later. |
| C5-5 | Stricter vendor vs platform: take the stricter when REAL OTP is enabled (ops). |

## Engineering shipped with this acceptance

- `services/cmp-004-identity-access/src/otp-limits.ts` — `lab` vs `production` profiles.
- Select via `SF_CMP004_OTP_PROFILE` or `SF_ENVIRONMENT=PRODUCTION`; per-limit env overrides supported.
- Lab defaults remain 30s resend / looser failed-attempt budget / 60 IP per minute.
- Unit coverage for profile resolution and existing resend throttle.

## Non-claims

Not VERIFIED / CERTIFIED / G6. Not DigiLocker REAL. Not national identity policy.
