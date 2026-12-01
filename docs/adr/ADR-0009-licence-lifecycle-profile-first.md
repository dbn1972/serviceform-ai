# ADR-0009: Licence lifecycle profile first (after certificate)

| Field | Value |
|---|---|
| Status | **PROPOSED** (awaiting human acceptance before any CMP-015 machine edit) |
| Proposed by | Cursor cloud worker implementing owner C7, 1 December 2026 Asia/Calcutta |
| Owner direction | Debabrata Nayak — C7 ACCEPTED: first new profile after certificate is **licence with renewal/expiry**; renewal = new linked case; do not edit the certificate machine in place |
| Date | 1 December 2026 (proposed) |
| Changes | None yet. Proposes versioned lifecycle profiles (design note B9). No frozen contract hash changes in this proposal. DigiLocker remains SIMULATED. |
| Related | C7, C2, ADR-0003, CMP-015, CMP-016, CMP-022/024, CMP-052, `docs/design/b09-case-lifecycle-profiles.md` |

## Context

CMP-015 today has one fixed 17-state machine built for a certificate that is issued once. Licence packs already exist as SAMPLE_LAB DRAFT stubs, but there are no renewal, expiry, suspension, or amendment states. Editing the compiled certificate machine in place for one service would break Constitution metadata norms and pin immutability.

Owner C7 (2026-12-01 Asia/Calcutta) orders the build sequence: **licence with renewal/expiry first**, then permit conditions, then registration. Renewal must start a **new linked case** (cleaner audit) rather than mutate the original case into a renewed state without a new pin graph.

## Decision (proposed — do not implement until accepted)

### D-1 Versioned lifecycle profiles

Published, versioned **lifecycle profiles** (CMP-033 metadata) that a TenantServiceBinding pins like any other metadata version. The current machine becomes profile `certificate@1.0.0`, proven byte-for-byte equivalent by a golden transition-matrix test before any new profile ships.

### D-2 First new profile: licence

`licence@1.0.0` adds renewal/expiry (and later suspension/revocation hooks via CMP-024). Statutory windows, grace periods, and conditions are **owner-supplied** — agents invent none.

### D-3 Renewal = new linked case

A renewal creates a new application that references the prior case/credential. In-flight pins stay on the original case. No silent repoint.

### D-4 No in-place CMP-015 edit

The compiled ALWAYS_LEGAL table is not edited for one service. Profile loading lands behind an ADR-accepted CCR (pin set thirteenth key or workflow-carried profile ref — choose in the CCR, not here).

## Consequences

- Certificate-style services stay on `certificate@1.0.0` with scrutiny-first (C2).
- Single-stage skip (C2 option b) is deferred to a later profile, not a back-door transition.
- Independent builders must not treat this ADR as ACCEPTED until the owner records acceptance.

## Alternatives considered

- Edit CMP-015 states in place for licences — **rejected** (owner C7; Constitution metadata / pin immutability).
- Renew by mutating the same case state graph without a new case — **rejected** (weaker audit; owner prefers new linked case).

## Non-claims

**CERTIFIED=false · G6=false · DigiLocker REAL=false · self_certified=false.** Not statute. Not VERIFIED until independent evidence agents run.
