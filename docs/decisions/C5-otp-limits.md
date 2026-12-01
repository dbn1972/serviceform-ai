# C5 — Production OTP rate limits (owner confirmation needed)

Status: **OPEN — owner decision required.** Implemented as SAMPLE_LAB-safe interim defaults in CMP-004.
Related: UAT A10 (OTP resend), citizen identity BFF, `services/cmp-004-identity-access`.
Not an ADR: documents lab behaviour and limits that need owner sign-off before production.

## What the lab implements today

Constants in `services/cmp-004-identity-access/src/commands.ts`:

| Limit | Value | Behaviour |
|-------|-------|-----------|
| Resend gap (`OTP_RESEND_AFTER_MS`) | **30 seconds** | A new challenge for the same mobile before the gap returns `SF-SYS-003` with detail `OTP_RESEND_TOO_SOON` and `retry_after_ms`. |
| Hourly issuance cap (`CHANNEL_CHALLENGE_HOURLY_CAP`) | **10 challenges / rolling hour** | Per-mobile cap; exceeds cap returns `SF-SYS-003` with detail `CHANNEL_CHALLENGE_RATE_LIMITED`. |
| Challenge TTL | 5 minutes | Existing OTP validity window. |
| Failed verify budget | 10 attempts / 15 minutes | Per channel hash; lockout path unchanged. |

Unit coverage: `services/cmp-004-identity-access/test/unit/otp-resend-throttle.test.ts` (resend gap and hourly cap).

These values are chosen to be safe for SAMPLE_LAB demos (reduce SMS/OTP spam and brute force) without implying statutory or national identity policy.

## Decisions the owner must make

| # | Question | Lab interim (not authoritative) |
|---|----------|----------------------------------|
| C5-1 | Minimum gap between OTP resends for the same mobile (seconds). | 30 |
| C5-2 | Maximum OTP challenges per mobile per hour (rolling window). | 10 |
| C5-3 | Should limits differ by channel (SMS vs email) or tenant overlay? | Single mobile channel only today |
| C5-4 | Citizen-facing copy when throttled (`retry_after` / hourly cap) — exact wording and locale. | API detail codes only; BFF may map in a later pass |
| C5-5 | Production connector (REAL OTP/SMS) vendor limits vs platform caps — which wins when stricter? | Unspecified |

## Until owner confirmation

- Treat **30s resend** and **10/hour** as **interim SAMPLE_LAB defaults** only.
- Do not document them as production policy in external citizen-facing material.
- Changing limits for production should update CMP-004 constants or tenant-scoped metadata via an approved CCR, then refresh contract tests and citizen BFF copy.