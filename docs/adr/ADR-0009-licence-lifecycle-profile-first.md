# ADR-0009: Licence lifecycle profile first (after certificate)

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| Accepted by | Debabrata Nayak (owner), 12 December 2026 Asia/Calcutta — C7 next step / SF-136 (accept ADR-0009; ship smallest SAMPLE_LAB licence renew/expiry profile); recorded by Cursor cloud worker |
| Proposed by | Cursor cloud worker implementing owner C7, 1 December 2026 Asia/Calcutta |
| Owner direction | Debabrata Nayak — C7 ACCEPTED: first new profile after certificate is **licence with renewal/expiry**; renewal = new linked case; do not edit the certificate machine in place |
| Date | 1 December 2026 (proposed); 12 December 2026 (accepted) |
| Changes | ADR acceptance + SAMPLE_LAB versioned profiles + CMP-015 `certificate@1.0.0` equivalence harness. No frozen contract hash changes. DigiLocker remains SIMULATED. |
| Related | C7, C2, ADR-0003, CMP-015, CMP-016, CMP-022/024, CMP-052, `docs/design/b09-case-lifecycle-profiles.md`, `docs/change-requests/CCR-C7-001-lifecycle-profile-carriage.md` |

## Context

CMP-015 today has one fixed 17-state machine built for a certificate that is issued once. Licence packs already exist as SAMPLE_LAB DRAFT stubs, but there are no renewal, expiry, suspension, or amendment states. Editing the compiled certificate machine in place for one service would break Constitution metadata norms and pin immutability.

Owner C7 (2026-12-01 Asia/Calcutta) orders the build sequence: **licence with renewal/expiry first**, then permit conditions, then registration. Renewal must start a **new linked case** (cleaner audit) rather than mutate the original case into a renewed state without a new pin graph.

## Decision (accepted)

### D-1 Versioned lifecycle profiles

Published, versioned **lifecycle profiles** that a TenantServiceBinding / workflow metadata may reference. The current machine becomes profile `certificate@1.0.0`, proven byte-for-byte equivalent by a golden transition-matrix test before any new profile ships.

### D-2 First new profile: licence

`licence@1.0.0` adds renewal/expiry **metadata** on SAMPLE_LAB. Statutory windows, grace periods, and conditions are **owner-supplied** — agents invent none. Expiry overlay hooks are not new CMP-015 authoritative states in this slice.

### D-3 Renewal = new linked case

A renewal creates a new application that references the prior case/credential. In-flight pins stay on the original case. No silent repoint.

### D-4 No in-place CMP-015 edit

The compiled ALWAYS_LEGAL table is not edited for one service. Carriage for SAMPLE_LAB is **workflow metadata** (`lifecycle_profile_ref`) per CCR-C7-001; a thirteenth pin remains deferred. Runtime profile loading of `planTransition` is a follow-up behind that CCR.

## Consequences

- Certificate-style services stay on `certificate@1.0.0` with scrutiny-first (C2).
- Single-stage skip (C2 option b) is deferred to a later profile, not a back-door transition.
- SAMPLE_LAB may bind licence packs to `licence@1.0.0` without inventing statute.

## Alternatives considered

- Edit CMP-015 states in place for licences — **rejected** (owner C7; Constitution metadata / pin immutability).
- Renew by mutating the same case state graph without a new case — **rejected** (weaker audit; owner prefers new linked case).

## Acceptance record

Accepted 12 December 2026 Asia/Calcutta by Debabrata Nayak (C7 / SF-136). Licence lifecycle profile first; renewal = new linked case; no in-place CMP-015 machine edit; SAMPLE_LAB `licence@1.0.0` shipped with null expiry windows.

## Non-claims

**CERTIFIED=false · G6=false · DigiLocker REAL=false · self_certified=false.** Not statute. Not VERIFIED until independent evidence agents run.
