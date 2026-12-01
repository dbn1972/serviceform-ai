# C4 — Age and date rules on applicant date of birth

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted: keep **DATE_IN_FUTURE** refuse; per-service min/max age only when owner supplies numbers; measure on **submission date**; no global age.  
Related: UAT A8, CMP-009, CMP-008, CMP-033.

## Decision record

| # | Decision |
|---|----------|
| C4-1 | No invented ages. Hooks exist as `SAMPLE_LAB_DUMMY` placeholders with null bounds. |
| C4-2 | When configured, measure on **submission date**. |
| C4-3 | Hard block only for calendar facts (future DOB) until owner supplies policy numbers. |
| C4-4–C4-5 | Counting method and Studio authoring wait on real values. |

## Engineering shipped with this acceptance

- CMP-009 `DATE_IN_FUTURE` unchanged.
- Metadata hooks: `packages/m10-sample-lab/src/age-field-hooks.ts` (enforcement `NONE` while bounds are null).

## Non-claims

Not VERIFIED / CERTIFIED / G6. Not statutory age policy.
