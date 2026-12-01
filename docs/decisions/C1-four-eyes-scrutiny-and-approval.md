# C1 — One officer holding both scrutiny and approving roles

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted option: **(b) Four-eyes with logged override** as the platform default; **(c) ALLOW** only via per-service / SAMPLE_LAB overlay for low-risk lab packs. Never ship production with silent (c).  
Related: UAT C1 (blocks A13, B7), CMP-015, CMP-017, OPA `sf/authz`, CMP-031 audit.

## Decision record

| # | Decision |
|---|----------|
| C1-1 | Same person may scrutinise and decide only with a **logged override** (platform default), or via an explicit **ALLOW** overlay (SAMPLE_LAB). |
| C1-2 | Rule is **metadata / env driven** (not named-service code). |
| C1-3 | Overrides appear on the CMP-031 audit trail as `action_class: OVERRIDE` with `override_reason_code`. |
| C1-4 | Absence of a second officer: use override reason `SOLE_ELIGIBLE_OFFICER` (catalogue); SLA/reassignment remains a later ops topic. |

## Engineering shipped with this acceptance

- CMP-015 domain check uses prior `ENTER_DECISION_PENDING` OFFICER actor (internal transition trail; actor_id not leaked on list API).
- Modes: `ENFORCE` \| `OVERRIDE` (default for production) \| `ALLOW` (SAMPLE_LAB overlay via `SF_CMP015_FOUR_EYES_MODE` / `SF_SAMPLE_LAB_FOUR_EYES_OVERLAY` / lab environments).
- Command body may carry `override_reason_code` when OVERRIDE mode applies.
- SAMPLE_LAB catalogue: `packages/m10-sample-lab/src/four-eyes-catalogue.ts`.

## Non-claims

Not VERIFIED / CERTIFIED / G6. Not DigiLocker REAL. Not statute.
