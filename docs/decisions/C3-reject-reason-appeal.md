# C3 — Reject reasons and appeal (owner decision needed)

Status: **OPEN — owner decision required.** Implemented as SAMPLE_LAB placeholders only.
Related: UAT A7 (reject reason), CMP-015 (case transitions), CMP-028 (appeal review).
Not an ADR: no architecture rule changes; this records what the lab shows and what the owner must confirm.

## What the lab does today

- A HUMAN `REJECT` needs an explicit confirmation **and** a reason code from the published
  SAMPLE_LAB reject-reason catalogue. The code is stored on the CMP-015 `RECORD_REJECTED`
  transition (`reason_code`) and in the audit row; the applicant sees the mapped sentence.
- The platform host refuses `RECORD_REJECTED` / `REJECT` without a `reason_code`
  (`SF-SYS-003`, detail `REASON_CODE_REQUIRED`). The officer BFF additionally refuses codes that
  are not in the published catalogue.
- Catalogue source of truth for the lab: `fixtures/lab/platform/reject-reason-catalogue.json`,
  mirrored in `packages/m10-sample-lab/src/reject-reason-catalogue.ts`. **Labelled SAMPLE_LAB,
  not statute.** No existing reject-reason list existed, so this was added as a lab fixture.
- The citizen certificate page shows the rejection reason and hides the "Certificate issued" and
  "Saved to DigiLocker" tracker steps after a rejection.
- The appeal call-to-action is **not shown**: the catalogue carries
  `appeal.configured = false` (CMP-028 is not mounted on the lab host and has no configured
  appeal window). The CTA appears only when `appeal.configured = true` **and** a window is set.

## Decisions the owner must make

| # | Question | Lab placeholder (not authoritative) |
|---|----------|-------------------------------------|
| C3-1 | Confirm, edit or replace the reject-reason list (codes, officer labels, applicant wording). | `EVIDENCE_NOT_ACCEPTABLE`, `RESIDENCE_NOT_ESTABLISHED`, `DETAILS_MISMATCH`, `DEFICIENCY_NOT_RESOLVED`, `DUPLICATE_APPLICATION` |
| C3-2 | Is the list per service/catalogue entry or shared across services? | One list keyed to `IND-SOC-002` |
| C3-3 | Is an appeal available after rejection? If yes, what is the appeal window (days) and from which date does it run? | Not configured (`window_days: null`) |
| C3-4 | Who receives an appeal (CMP-028 reviewer role) and is a different officer required? | Unspecified |
| C3-5 | Must the applicant be told the appeal route/deadline in the rejection notice and notification template? | Not included |
| C3-6 | Where should the appeal CTA link? CMP-028 has no citizen portal route yet; the lab shows plain text only when configured. | No link |

## Known gaps needing a Contract Change Request (not done here)

- **Optional officer note on REJECT.** CMP-015 `RECORD_REJECTED` accepts only a coded
  `reason_code`; there is no free-text field. The lab therefore offers the reason code only and
  does not collect a note it could not store. A note needs a CCR (new CMP-015 field or an
  evidence/narrative reference) plus a privacy review of free text on rejection notices.
- **Free-text note on a deficiency request** (A14) has no CMP-019 field either. Interim: the
  officer note (plain text, up to 96 bytes) rides on the notice as a base64url suffix of the
  published `instruction_ref` and is decoded for the applicant. Replace with a proper field via CCR.

## Do not infer

Statutory grounds for rejection, appeal rights and time limits are legal policy. Nothing in this
repository asserts them. Until the owner answers C3-1…C3-6 the lab list stays labelled SAMPLE_LAB
and must not ship to a production tenant.
