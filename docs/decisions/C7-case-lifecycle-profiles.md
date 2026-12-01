# C7 — Case lifecycle profiles to support first (owner decision needed)

Status: **OPEN — owner decision required.** Lab keeps the single certificate-style lifecycle.
Related: UAT B9, CMP-015 state machine, CMP-022/024 credential and revocation, ADR needed.

## What exists today

CMP-015 has one fixed 17-state machine
(`services/cmp-015-application-case/src/domain/model.ts`): DRAFT … SUBMITTED, scrutiny,
deficiency, verification, decision, signing, ISSUED, CLOSED, plus withdrawal and cancellation
(ADR-0003). It fits a certificate that is issued once. It has no renewal, expiry, suspension,
conditions or amendment states.

## Decisions the owner must make

| # | Question | Notes |
|---|----------|-------|
| C7-1 | Which profile comes first: licence with renewal and expiry, permit with conditions, registration, or something else? | Order of build. |
| C7-2 | For licences: renewal window, expiry, grace period, suspension and revocation rules. | Statutory values; the owner supplies them. CMP-024 already handles credential revocation. |
| C7-3 | For permits: how are conditions recorded, shown to the holder, and checked at inspection? | Possible link to CMP-018 inspection. |
| C7-4 | For registrations: is there an amendment or cancellation path, and who may perform it? | |
| C7-5 | Does a renewal reuse the original case, or start a new linked case? | Affects pins and audit. |

## Until the owner answers

- Do not edit the existing state machine for one service.
- Design note B9 proposes published, versioned lifecycle profiles; it needs an ADR before code.
  Applications must pin the profile version like every other metadata version.
