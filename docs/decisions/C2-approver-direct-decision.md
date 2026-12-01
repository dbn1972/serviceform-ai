# C2 — Can the approving desk decide from SUBMITTED? (owner decision needed)

Status: **OPEN — owner decision required.** Lab behaviour is unchanged by this note.
Related: UAT C2 (blocks A5, A13), CMP-015 state machine, CMP-016 workflow, CMP-017 tasks.

## What the lab does today

- CMP-015 has one fixed state machine. The only path to a decision is
  `SUBMITTED → RECEIVED → UNDER_SCRUTINY → DECISION_PENDING → APPROVED | REJECTED`
  (`services/cmp-015-application-case/src/domain/model.ts`). There is **no** direct
  `SUBMITTED → DECISION_PENDING` transition, so an approver cannot decide a case that scrutiny
  has not forwarded, whatever the UI shows.
- After UAT A13 the officer desk shows decision buttons only from the open HUMAN_TASK `role_code`:
  an approving-desk task offers Approve/Reject, a scrutiny task offers Forward. A session with no
  desk task gets no decision buttons instead of the old Approve/Reject fallback.
- An approver who opens a case that has not reached the Approving desk therefore sees no decision
  actions, and a direct API attempt is refused by CMP-015 (illegal transition) or OPA.

## Decision the owner must make

| # | Question | Options (not a recommendation) |
|---|----------|--------------------------------|
| C2-1 | Must scrutiny always forward a case before it can be decided? | (a) Yes, as today. (b) Some services may skip scrutiny (single-stage). (c) The approver may pull a case into scrutiny and decide. |
| C2-2 | If (a): what should the approver see when a case is not yet theirs? | A plain "This case is still with scrutiny" notice, or hide the case from the approving queue. |
| C2-3 | If (b): is it a per-service choice and who may configure it (Studio maker + checker)? | Per service metadata. |

## What each option needs

- **(a)** Copy only: a plain-language notice on the review screen when the case has no task for the
  signed-in desk. No contract change.
- **(b)** A second lifecycle profile in CMP-015 (a published, versioned state machine per service).
  That is design note B9 and needs an ADR before any code. The current machine must not be edited
  in place for one service.
- **(c)** New transitions and OPA rules; a stricter variant of (b). Also needs C1 answered.

## Until the owner answers

Keep scrutiny-first. Do not add a back door transition for one tenant or service.
