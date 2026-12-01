# C8 — Duplicate application for an already issued certificate (owner decision needed)

Status: **OPEN — owner decision required.** The lab **warns** and never blocks.
Related: UAT A19d, CMP-015 (case list), citizen apply form.

## What the lab does today

- When a signed-in citizen opens the apply form, the browser reads the citizen's own application
  list and checks for the same service (`catalogue_id`):
  - an **issued** application shows "You already have this certificate" with a link to it;
  - an application that is **submitted, awaiting payment, needs action or approved** shows
    "You already have an application in progress".
  - drafts, rejected, withdrawn and closed-without-issue cases do not warn.
- The warning is advisory. The applicant can continue and submit. Nothing is blocked.
- Limits: the check is made in the browser over the citizen's own list (first 50 cases) and is
  not an authoritative server rule. It does not compare subject matter (for example a different
  property for the same certificate type).
- Code: `apps/web-citizen/lib/portal/duplicates.ts`; component test
  `apps/web-citizen/test/duplicate-application.test.ts`.

## Decision the owner must make

| # | Question | Options (not a recommendation) |
|---|----------|--------------------------------|
| C8-1 | For an already **issued** certificate: block, warn, or allow? | Block, warn (today), allow. |
| C8-2 | For an application **in progress**: block, warn (today), allow? | As above. |
| C8-3 | Does an expired or revoked certificate count as "already issued"? | CMP-024 holds the credential status. |
| C8-4 | What makes two applications duplicates: same service and applicant only, or also a service-specific subject (property, vehicle, child)? | Needs a metadata field that names the subject key; no service-named code. |
| C8-5 | Is the rule per service (metadata) or global? | Per service is the generic choice. |
| C8-6 | Is a blocked citizen told why and offered a route (view existing, request correction)? | Wording from the owner. |

## What blocking would need

A server-side check in CMP-015 submit (see design note B4) using a published per-service duplicate
rule, with a tenant-negative test (another citizen's cases are never visible). The browser warning
alone must never be the control.

## Until the owner answers

Keep warn-only. Reject reason `DUPLICATE_APPLICATION` already exists in the SAMPLE_LAB reject
catalogue (C3) for officers who find a duplicate during scrutiny.
