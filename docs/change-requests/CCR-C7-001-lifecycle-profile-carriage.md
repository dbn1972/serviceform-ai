# CCR-C7-001: Lifecycle profile carriage (workflow metadata; no thirteenth pin yet)

| Field | Value |
|---|---|
| Status | **APPROVED FOR SAMPLE_LAB IMPLEMENTATION** under Debabrata Nayak C7 / SF-136 accept ADR-0009 (12 December 2026 Asia/Calcutta). Thirteenth pin remains deferred. |
| Change class | **Additive, non-breaking.** No FROZEN lock row changes (`SF-CON-VERSION-PINNING`, `SF-CON-APPLICATION-CASE-SM` hashes unchanged). |
| Components | CMP-015 (equivalence harness only), SAMPLE_LAB catalogues (`packages/m10-sample-lab`), platform lab host (`apps/api/src/platform`), docs |
| Related | ADR-0009 (ACCEPTED), C7, design note B9, Constitution #8 #9 #35 |

## Why

ADR-0009 D-1…D-4 require versioned lifecycle profiles and forbid editing the compiled certificate machine in place. ADR D-4 left the carriage choice to a CCR: **thirteenth TenantServiceBinding pin** vs **workflow-carried profile ref**.

## Decision (this CCR)

**Choose workflow-carried `lifecycle_profile_ref` for SAMPLE_LAB.**

- Catalogue / owner-config / workflow metadata may declare `lifecycle_profile_ref` (`certificate@1.0.0` or `licence@1.0.0`).
- CMP-015 continues to execute the compiled ALWAYS_LEGAL table until a later CCR wires runtime profile loading.
- A thirteenth `lifecycle_profile_version_id` pin on `SF-CON-VERSION-PINNING` is **deferred** (would need a FROZEN pin-graph CCR).

## Shipped in this slice (SAMPLE_LAB only)

1. `certificate@1.0.0` equivalence module in CMP-015 (golden transition matrix vs compiled `TRANSITIONS`).
2. `licence@1.0.0` SAMPLE_LAB profile: renewal = `NEW_LINKED_CASE`; expiry windows null (`SAMPLE_LAB_DUMMY`); credential overlay hooks only — **not** new CMP-015 states.
3. Lab routes `GET /v1/lab/lifecycle-profiles` (+ `/:catalogueId`) LOCAL/CI only.
4. Bindings: `IND-SOC-002` → certificate; `IND-BTP-001` / `IND-LAB-019` → licence.

## Out of scope / follow-ups

- Runtime `planTransition` profile loader.
- Thirteenth pin / CMP-033 `LIFECYCLE` kind.
- Permit conditions / registration profiles (later C7 order).
- Owner-supplied validity / grace / notice durations (invent none here).
- DigiLocker REAL · human G6 · CERTIFIED.

## Compatibility

Frozen contracts unchanged. Certificate journeys unchanged. Not CERTIFIED. G6=false.
