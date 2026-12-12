# C7 — Case lifecycle profiles to support first

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted order: first new profile after certificate = **licence with renewal/expiry**; then permit conditions; registration last. **Renewal = new linked case.** Do **not** edit the CMP-015 certificate machine in place.  
Related: UAT B9, ADR-0009 (**ACCEPTED** 12 Dec 2026 Asia/Calcutta / SF-136), design note B9, CCR-C7-001, CMP-015/016/022/024/052.

## Decision record

| # | Decision |
|---|----------|
| C7-1 | Licence with renewal/expiry first. |
| C7-2–C7-4 | Statutory windows/conditions/amendment rules are owner-supplied later — invent none. |
| C7-5 | Renewal starts a **new linked case**. |

## Engineering shipped (SF-136)

- ADR-0009 **ACCEPTED** (owner C7 / SF-136, 12 December 2026 Asia/Calcutta).
- `certificate@1.0.0` equivalence harness in CMP-015 (compiled TRANSITIONS golden matrix).
- SAMPLE_LAB `licence@1.0.0`: renewal = `NEW_LINKED_CASE`; expiry windows null (`SAMPLE_LAB_DUMMY`).
- Bindings: `IND-BTP-001`, `IND-LAB-019` → licence; `IND-SOC-002` → certificate.
- Lab routes `GET /v1/lab/lifecycle-profiles` (LOCAL/CI).
- CCR-C7-001: workflow-carried `lifecycle_profile_ref`; thirteenth pin deferred.
- **No** in-place CMP-015 ALWAYS_LEGAL edit. **No** new FROZEN states.

## Non-claims

Not VERIFIED / CERTIFIED / G6. DigiLocker REAL=false. Not statute.
