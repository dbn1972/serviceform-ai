# B11 — Privacy rights fulfilment desk

Status: PROPOSED. Related: CMP-061 privacy centre, CMP-030 consent, CMP-005 profile, CMP-031 audit, CMP-029 SLA, CMP-049 retention.

## Today

Citizens submit rights requests (access, correction, erasure, portability, consent withdrawal,
restrict) in the Privacy centre. CMP-061 stores them with a lifecycle. No officer or admin desk
works the queue. Retention periods are unbound (CMP-049), so erasure eligibility fails closed.

## Proposed desk

- **Queue**: requests for the tenant by type, status, age and SLA clock (CMP-029). Needs a list read
  for a privacy officer role in CMP-061 and an OPA role (new role `PRIVACY_OFFICER` is policy: owner
  names it).
- **Identity verification** step before any disclosure: record the method used (reuse CMP-004
  assurance; no new identity store).
- **Fulfil or deny** with a reason from a reason catalogue (owner-supplied, like C3). Fulfilment is
  orchestrated: CMP-061 asks each owning component for its part and records per-component outcome;
  it never deletes foreign tables.
- **Citizen view** shows plain-language status and the denial reason.
- Every action is audited (CMP-031); every disclosure is purpose-bound (CMP-030).

## Not decided here

Statutory deadlines, grounds for denial and what counts as sufficient identity verification are
legal policy; they come from the owner. The desk must not ship defaults that look like policy.

## Slices

1. Read-only queue with SLA clocks (needs list endpoint CCR).
2. Verify identity and fulfil or deny for ACCESS and CORRECTION only.
3. Remaining types after retention periods are bound.

## Tests

OPA tests for the officer role; tenant-negative (other tenant's requests invisible); a citizen can
only withdraw their own.
