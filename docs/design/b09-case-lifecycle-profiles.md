# B9 — Case lifecycle per service

Status: **IN PROGRESS** (ADR-0009 ACCEPTED 12 Dec 2026 Asia/Calcutta; SAMPLE_LAB `licence@1.0.0` shipped). Related: C7 (ACCEPTED), C2, ADR-0003, ADR-0009, CCR-C7-001, CMP-015, CMP-016, CMP-052.

## Today

CMP-015 has one fixed 17-state machine
(`services/cmp-015-application-case/src/domain/model.ts`) built for a certificate that is issued
once. Withdrawal and cancellation are request constructs, not states (ADR-0003).

## Proposal

Published, versioned **lifecycle profiles** that a service binding / workflow metadata references:

- A profile is a versioned document: states, legal transitions (command, from, to,
  class), terminal states, and which transitions need a human decision.
- The CMP-015 state machine stays authoritative and generic. The current machine is profile
  `certificate@1.0.0`, byte-for-byte equivalent, proven by a golden transition-matrix test.
- SAMPLE_LAB carriage is workflow metadata (`lifecycle_profile_ref`) per CCR-C7-001. A thirteenth
  pin on the FROZEN TenantServiceBinding pin set remains deferred.
- Applications keep their case-machine pin graph; silent repoint forbidden (Constitution #35).

## Candidate profiles (order is decision C7, owner-owned)

Licence with renewal and expiry (**shipped SAMPLE_LAB `licence@1.0.0`** — renewal = new linked
case; expiry windows null until owner statute); then permit with conditions; registration with
amendment/cancellation. Future CMP-015 states (for example EXPIRED) need a later CCR — not this slice.

## Risks

- Migration of existing cases to a profile: none needed if `certificate@1.0.0` is identical.
- OPA actions per transition must be derived from the profile, not duplicated by hand.
- Analytics and the citizen status mapping (`portalStatus`) must read the profile's state classes.

## Slices

1. ADR + CCR text — **done** (ADR-0009 ACCEPTED; CCR-C7-001).
2. Equivalence test harness: current machine vs data-driven `certificate@1.0.0` — **done**.
3. Profile loader behind a feature flag in the lab only — **deferred** (catalogue + lab GET only).
4. First new profile after C7 — **done** (`licence@1.0.0` SAMPLE_LAB; no invented statute).
