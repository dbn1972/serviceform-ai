# C2 — Can the approving desk decide from SUBMITTED?

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted option: **(a) Scrutiny must forward first** for certificate-style services. Approving queue shows plain-language **“still with scrutiny”**. Single-stage skip deferred to **C7 / ADR-0009** lifecycle profiles.  
Related: UAT C2 (blocks A5, A13), CMP-015, CMP-016, CMP-017.

## Decision record

| # | Decision |
|---|----------|
| C2-1 | Scrutiny always forwards before a human approve/reject on the certificate machine. |
| C2-2 | Approving desk sees “This case is still with scrutiny…” when the case is not yet `DECISION_PENDING`. |
| C2-3 | Per-service single-stage profiles wait on C7 ADR — **no back-door transitions** and no in-place CMP-015 edit. |

## Engineering shipped with this acceptance

- Officer `decide(APPROVE|REJECT)` refuses unless `DECISION_PENDING`.
- `FORWARD` still advances intake → `DECISION_PENDING`.
- Combined SAMPLE_LAB case desk gains FORWARD so the golden path is forward-then-decide (C1 lab ALLOW covers same-person).
- Review UI shows the scrutiny notice for the approving desk.

## Non-claims

Not VERIFIED / CERTIFIED / G6. Not DigiLocker REAL.
