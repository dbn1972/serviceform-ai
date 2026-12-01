# C1 — One officer holding both scrutiny and approving roles (owner decision needed)

Status: **OPEN — owner decision required.** Nothing was changed in the lab for this item.
Related: UAT C1 (blocks A13, B7), CMP-015 (case transitions), CMP-017 (tasks), OPA `sf/authz`.
Not an ADR: no architecture rule changes until the owner picks an option. A per-case rule would
need a Contract Change Request (see "What each option needs").

## What the lab does today

- The lab officer `sample-lab-case-officer-1` holds `SAMPLE_LAB_CASE_OFFICER`,
  `SAMPLE_LAB_SCRUTINY_OFFICER` and `SAMPLE_LAB_APPROVING_AUTHORITY` (`fixtures/lab/platform/officers.json`).
  That one person can forward a case from scrutiny and then approve or reject the same case.
- Dedicated single-role officers exist for both desks (`sample-lab-scrutiny-officer-1`,
  `sample-lab-approving-officer-1`).
- The desk actions shown follow the open HUMAN_TASK `role_code` (UAT A13). They do not look at who
  performed the earlier step.
- Maker-checker (CMP-051) is enforced for **publication** (the maker cannot approve their own
  request). Nothing equivalent exists per case.

## Decision the owner must make

| # | Question | Options (not a recommendation) |
|---|----------|--------------------------------|
| C1-1 | May the same person scrutinise and decide the same case? | (a) Never: per-case four-eyes enforced. (b) Allowed with a logged override that needs a reason. (c) Allowed. |
| C1-2 | Does the rule apply to every service or is it chosen per service / per desk pair? | Per service metadata, global, or per tenant overlay. |
| C1-3 | If (b): who reviews overrides and where do they appear (audit ledger, ops report, officer banner)? | Unspecified. |
| C1-4 | What happens to a case when the only eligible second officer is absent (SLA clock, reassignment)? | Unspecified. |

## What each option needs

- **(a) Enforce.** OPA needs the prior actors of the case as input (today only actor, resource
  and action are passed), or CMP-015 must expose "last scrutiny actor" to the decision call. That is
  a contract change (CMP-015 read model or OPA input) and a tenant-negative test set. The rule must
  be metadata-driven (Constitution: no named-service branching).
- **(b) Override.** Needs an override reason catalogue, a CMP-031 audit event and an officer-facing
  confirmation. Reason codes come from the owner.
- **(c) Allow.** No code change; document it in the desk guidance so it is a visible choice.

## Until the owner answers

- Keep the combined lab role for the golden path; label it SAMPLE_LAB.
- Do not ship a production tenant where one person can do both steps unless the owner chose (b) or (c).
- B7 (workflow designer: role pickers) should not hard-code a four-eyes rule.
