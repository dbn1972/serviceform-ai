# Architecture Decision Records

| ADR | Title | Status |
|---|---|---|
| [ADR-0001](ADR-0001-canonical-build-sequence.md) | Canonical executable build sequence | ACCEPTED (3 Oct 2026) |
| [ADR-0002](ADR-0002-canonical-event-envelope.md) | Canonical wire envelopes use the AWS v1.7 snake_case field set | ACCEPTED (3 Oct 2026) |
| [ADR-0003](ADR-0003-withdrawal-cancellation-request-states.md) | Withdrawal/cancellation request constructs are not CMP-015 states | ACCEPTED (5 Oct 2026) |
| [ADR-0004](ADR-0004-greenfield-repository.md) | Greenfield repository; earlier codebase is reference only | ACCEPTED (3 Oct 2026) |
| [ADR-0005](ADR-0005-authorization-policy-version-for-in-flight-cases.md) | Runtime authorization uses current effective published policy | ACCEPTED (5 Oct 2026) |
| [ADR-0006](ADR-0006-per-component-write-roles.md) | Per-component database write roles | ACCEPTED (3 Oct 2026, Option A + ten privilege-layer conditions) |
| [ADR-0007](ADR-0007-citizen-tenant-context-and-portal-session.md) | Citizen tenant context on tenant portals, and portal sessions | ACCEPTED (29 Nov 2026 Asia/Calcutta; Debabrata Nayak — non-DigiLocker complete-all) |
| [ADR-0008](ADR-0008-trusted-bff-proxy-for-rate-limits.md) | Trusted BFF hop for client address (rate limits) | ACCEPTED (29 Nov 2026 Asia/Calcutta; Debabrata Nayak — non-DigiLocker complete-all; N-3 still PROPOSED) |
| [ADR-0009](ADR-0009-licence-lifecycle-profile-first.md) | Licence lifecycle profile first (after certificate) | **ACCEPTED** (12 Dec 2026 Asia/Calcutta; Debabrata Nayak — C7 / SF-136; SAMPLE_LAB `licence@1.0.0` renew = new linked case; no in-place CMP-015 edit) |

ADR-0003 and ADR-0005 were accepted 5 October 2026 by Debabrata Nayak. They do **not** freeze
M05 contracts. UX4G as the only UI base remains an open item, not ADR-0006.
Only a human approver can accept an ADR. ADR-0007 and ADR-0008 were accepted 29 November 2026
Asia/Calcutta under Debabrata Nayak’s non-DigiLocker complete-all direction (SF-111 / SF-113).
ADR-0009 was accepted 12 December 2026 Asia/Calcutta under Debabrata Nayak’s C7 / SF-136 direction
(licence first; renewal = new linked case; SAMPLE_LAB profile only; CCR-C7-001 workflow carriage).
FROZEN `SF-CON-PORTAL-PLACEMENT` PREPROD/PRODUCTION enum expansion still needs a CCR.
**CERTIFIED=false · G6=false · DigiLocker REAL=false.**
