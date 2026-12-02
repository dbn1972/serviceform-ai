# C8 — Duplicate application for an already issued certificate

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted: **Issued → warn + allow continue** by default; **in progress → block second submit** for same service + applicant. Per-service metadata may tighten to block-on-issued. **Server-side rule required** for any block.  
Related: UAT A19d, CMP-015, citizen apply form.

## Decision record

| # | Decision |
|---|----------|
| C8-1 | Issued: warn (default); may tighten to block via metadata. |
| C8-2 | In progress: **block**. |
| C8-3 | Expired/revoked credential treatment deferred (CMP-024). |
| C8-4 | Match key today: service_id + applicant_id (subject-key metadata later). |
| C8-5 | Per-service / env overlay. |
| C8-6 | Citizen sees why and a link to the existing application. |

## Engineering shipped with this acceptance

- CMP-015 SUBMIT evaluates duplicate policy before commit (`SF-APP-002` + detail codes).
- Citizen UX blocks submit for in-progress; warns for issued.
- Tenant-negative: peer list is always the applicant’s own cases under RLS (another citizen’s cases never appear).

## Non-claims

Not VERIFIED / CERTIFIED / G6. Not DigiLocker REAL.
