# B9 — Case lifecycle per service

Status: PROPOSED. **Needs an accepted ADR before any code.** Related: C7 (ACCEPTED 2026-12-01), C2, ADR-0003, ADR-0009 (PROPOSED), CMP-015, CMP-016, CMP-052.

## Today

CMP-015 has one fixed 17-state machine
(`services/cmp-015-application-case/src/domain/model.ts`) built for a certificate that is issued
once. Withdrawal and cancellation are request constructs, not states (ADR-0003).

## Proposal

Published, versioned **lifecycle profiles** that a service binding pins like any other metadata:

- A profile is a metadata document (CMP-033): states, legal transitions (command, from, to,
  class), terminal states, and which transitions need a human decision.
- The CMP-015 state machine stays authoritative and generic: it loads the pinned profile for the
  case instead of the compiled constant. The current machine becomes profile
  `certificate@1.0.0`, byte-for-byte equivalent, proven by a golden transition-matrix test.
- The twelve-pin set gains a thirteenth, or the workflow pin carries the profile reference. That is
  a contract change to the TenantServiceBinding pin set (FROZEN) and needs an ADR plus a CCR.
- Applications pin the profile version at draft create; in-flight cases keep it.

## Candidate profiles (order is decision C7, owner-owned)

Licence with renewal and expiry; permit with conditions; registration with amendment/cancellation.
Each adds states (for example EXPIRED, RENEWAL_DUE, SUSPENDED) and timers driven by CMP-016/CMP-029.

## Risks

- Migration of existing cases to a profile: none needed if `certificate@1.0.0` is identical.
- OPA actions per transition must be derived from the profile, not duplicated by hand.
- Analytics and the citizen status mapping (`portalStatus`) must read the profile's state classes.

## Slices

1. ADR + CCR text (this repository does not decide).
2. Equivalence test harness: current machine vs data-driven `certificate@1.0.0`.
3. Profile loader behind a feature flag in the lab only.
4. First new profile after C7.
