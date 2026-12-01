# C4 — Age and date rules on applicant date of birth (owner decision needed)

Status: **OPEN — owner decision required.** Only the future-date refusal is implemented.
Related: UAT A8 (future DOB), CMP-009 dynamic forms, CMP-008 rules, CMP-033 metadata.

## What the lab does today

- CMP-009 refuses a `format: date` value that is **later than today (UTC)** with issue code
  `DATE_IN_FUTURE` (`services/cmp-009-dynamic-forms/src/domain/schema.ts`). This is a calendar
  fact, not a policy: nobody is born in the future. A unit test covers it.
- No minimum or maximum age is enforced anywhere. The Residence sample asks for date of birth but
  its only indicative check is months of residence.
- The SAMPLE_LAB data used in UAT included a DOB in 2035; that is now refused at validation.

## Decisions the owner must make

| # | Question | Notes |
|---|----------|-------|
| C4-1 | Does any service have a minimum age? Maximum age? | Per service, never global. Values come from the owner, not from this repository. |
| C4-2 | Measured on which date: application date, submission date, a cut-off date, or a service-defined date? | Changes the answer for borderline cases. |
| C4-3 | Is a failed age rule a **hard block at the form** (CMP-009 validation) or an **advisory** shown with the indicative check (CMP-008)? | Constitution §20 keeps eligibility decisions human; a block is only appropriate for facts, not for statutory eligibility. |
| C4-4 | How is age counted (completed years, months)? | Needed to avoid off-by-one disputes. |
| C4-5 | Where is the rule authored? | Studio forms designer (min/max date constraint) or Studio rules designer (decision table). Both are metadata; no service-named code. |

## Until the owner answers

- Keep only the future-date check.
- Do not add age limits to any published form or rule pack, even as SAMPLE_LAB defaults that look
  like policy.
