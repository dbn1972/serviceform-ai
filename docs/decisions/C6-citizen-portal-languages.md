# C6 — Languages the citizen portal must support at launch

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted: launch **English + Hindi**; third language = **tenant overlay**; English authoritative for disputes until legal says otherwise; maker-checker for translated eligibility text. **Do not machine-translate statute.**  
Related: UAT B10, CMP-053, CMP-054, CMP-009, CMP-025.

## Decision record

| # | Decision |
|---|----------|
| C6-1 | Launch languages: English, Hindi. |
| C6-2 | Additional languages via tenant overlay (state language). |
| C6-3 | Eligibility / legal translations need maker-checker. |
| C6-4 | English authoritative for disputes until legal says otherwise. |
| C6-5–C6-6 | Extra scripts and notification language follow-ups remain open. |

## Engineering shipped with this acceptance

- CMP-053 metadata hooks: `packages/m10-sample-lab/src/localization-launch.ts`.
- Citizen `LanguageSwitch` scaffolding (sets `html lang`, stores preference) — chrome only; no machine-translated statute strings.

## Non-claims

Not VERIFIED / CERTIFIED / G6. Not a complete localisation of forms or certificates.
