# B4 — Move submit-time checks from the citizen BFF to the backend

Status: PROPOSED. Related: CMP-009, CMP-011, CMP-013, CMP-015, CMP-020, CMP-021, CMP-008.

## Today

`apps/web-citizen/app/api/portal/applications/route.ts` validates the data (CMP-009 call), requires
an available evidence document, applies the fee shortcut for the lab and checks the declaration.
Calling CMP-015 submit directly skips all of that; assisted apply and future mobile or API clients
would not get the checks. Rules are advisory at submit (Constitution §20).

## Proposed shape

A **submit orchestrator** in the platform host (behind the gateway, CMP-036), called by every
client:

1. Load the case and its pins (form, evidence policy, fee).
2. CMP-009: validate the working data against the pinned form version (authoritative).
3. CMP-011/CMP-013: the evidence requirements for the pinned policy are satisfied by AVAILABLE
   documents owned by this applicant.
4. CMP-020/CMP-021: fee computed from the pinned fee version and settled, or zero-fee path.
5. Declaration accepted (a published form field or a policy flag, not a BFF string).
6. Call CMP-015 `SUBMIT` with an idempotency key, recording the check results by reference.

All network calls happen before the authoritative database transaction of CMP-015; none inside it
(absolute prohibition). The BFF only relays and shows plain-language problems, using the same
`plainFailure` copy as other portals.

## Contract impact

Likely a CCR: either a new orchestrator operation in the gateway contract or an extension of the
CMP-015 submit contract to carry check references. Refusal codes must be stable so the UI can map
them. Design before code.

## Slices

1. Extract the BFF checks into the orchestrator behind the same route, BFF unchanged for users.
2. Switch assisted apply to the orchestrator.
3. Remove the BFF copies once the API tests below pass.

## Acceptance (from the brief)

API tests call submit directly, bypassing the BFF, and are refused for: missing evidence, unpaid
fee, missing declaration, invalid fields. Tenant-negative: another citizen's document is refused.
