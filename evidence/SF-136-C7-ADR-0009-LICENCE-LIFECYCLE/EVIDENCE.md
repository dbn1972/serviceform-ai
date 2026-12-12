# SF-136 — C7 / ADR-0009 licence lifecycle (SAMPLE_LAB)

**Stamp:** `CERTIFIED=false` · `G6=false` · `self_certified=false` · DigiLocker **SIMULATED** · SAMPLE_LAB_DUMMY  
**Branch tip (pre-commit):** see `code-sha.txt`  
**Owner direction:** accept ADR-0009; ship smallest versioned licence renew/expiry profile on SAMPLE_LAB; invent no statute.

## Verdict

ADR-0009 recorded **ACCEPTED**. `certificate@1.0.0` equivalence harness passes against compiled CMP-015 `TRANSITIONS`. SAMPLE_LAB `licence@1.0.0` ships with renewal = `NEW_LINKED_CASE` and null expiry windows. No FROZEN contract hash change. No in-place CMP-015 ALWAYS_LEGAL edit. Agents do not self-certify.

## What shipped

| Area | Detail |
|---|---|
| ADR | `docs/adr/ADR-0009-licence-lifecycle-profile-first.md` Status **ACCEPTED** (12 Dec 2026 Asia/Calcutta) |
| CCR | `docs/change-requests/CCR-C7-001-lifecycle-profile-carriage.md` — workflow-carried `lifecycle_profile_ref`; thirteenth pin deferred |
| CMP-015 | `src/domain/lifecycle-profile.ts` + unit golden matrix |
| SAMPLE_LAB | `packages/m10-sample-lab/src/lifecycle-profiles.ts` + fixture + lab GET routes |
| Packs | `IND-BTP-001` / `IND-LAB-019` owner-config + workflow carry `licence@1.0.0` |

## Tests executed

| Suite | Result | Log |
|---|---|---|
| CMP-015 unit (incl. lifecycle-profile) | **160 passed** | `logs/cmp015-lifecycle-unit.log` |
| m10 + api lifecycle / C1–C9 catalogues | **13 passed** | `logs/sample-lab-api-lifecycle.log` |
| typecheck cmp-015 / m10 / api | **pass** | `logs/typecheck-*.log` |

## Explicit non-claims

- Not VERIFIED / CERTIFIED / G6
- DigiLocker REAL=false
- No invented validity / grace / notice statute
- No new CMP-015 authoritative states (`EXPIRED` / `RENEWAL_DUE` remain credential overlay hooks only)
- Runtime `planTransition` profile loader deferred (CCR follow-up)

## Recommended gate

Design/Develop complete for ADR accept + SAMPLE_LAB profile slice. Independent evidence agents may recommend VERIFIED after CI; agents do **not** CERTIFY. Human G6 remains open.
