# B5-B8 — Designer depth (forms, rules, workflow, fee/SLA/evidence/credential)

Status: PROPOSED. One note for four related areas. Each slice stays inside the owning contract and
needs contract tests. Real component ids: CMP-009 forms, CMP-008 rules, CMP-016 workflow, CMP-020
fee, CMP-029 SLA, CMP-011 evidence requirements, CMP-022 credential, CMP-034 master data,
CMP-053 localization, CMP-058 semantic registry. (The UAT brief names CMP-010 for code sets and
CMP-011 for localisation; those are CMP-034 and CMP-053.)

## B5 Forms designer

| Capability | Owner / contract | Notes |
|------------|------------------|-------|
| Upload field bound to an evidence requirement | CMP-009 schema extension + CMP-011 requirement id | The form carries a reference, not a file rule. |
| Repeating groups and tables | CMP-009 | JSON Schema `array` of objects; UX4G table renderer; max rows. |
| Calculated read-only fields | CMP-009 | A restricted expression language evaluated server-side; no code execution. |
| Dropdowns from master data | CMP-034 code sets (e.g. LGD) | Value list is a pinned code-set version so published forms stay immutable. |
| Multilingual labels | CMP-053 | Depends on owner decision C6. |
| Conditions: AND/OR, numeric/date comparison, several rules per field | CMP-009 visibility model + Studio condition editor | Today a second rule on a field replaces the first and operators are only "is" and "has any answer". |

First slice: multiple rules per field and AND/OR with numeric comparison (editor plus CMP-009
contract test). It has no dependency on other work.

## B6 Rules designer

Add Date and List input types; hit policies beyond first-match (collect, priority); several decision
tables per service; input binding from a form-field picker (reads the pinned form). Outcomes stay
advisory (Constitution §20). Deterministic rules run in GoRules via CMP-008; the designer only
authors the decision model. First slice: input types plus the field picker.

## B7 Workflow designer

Pickers for role, organisation and jurisdiction (CMP-002, CMP-003, role catalogue from CMP-004)
instead of typed UUIDs; timer by duration or SLA clock reference (CMP-029); escalation and
reassignment on breach; sub-processes; parallel reviewers. Show node settings on the node. Replace
the fixture-published demo workflow with one published through Studio (needs B1 for the binding).
Temporal remains the sequencer; the designer emits the published graph. Do not hard-code a
four-eyes rule (see C1). First slice: the three pickers.

## B8 Fee, SLA, evidence, credential

- **Fees:** conditional lines by applicant category, concessions, waivers, late fees, tax. Enter in
  rupees, store in paise (integer arithmetic, no floats). Needs fee-rule vocabulary from the owner;
  none is invented here.
- **SLA:** duration picker (days or hours) replacing ISO text; working-day calendar with holidays
  (calendar data is owner-supplied); reminders and escalation levels.
- **Evidence:** document types from master data (CMP-034), file types and size per requirement,
  "required when" conditions using the same condition model as B5.
- **Credential:** certificate layout preview, field mapping from form answers, signatory and seal,
  validity period, QR and verification URL (CMP-022, CMP-023).

## Cross-cutting

- Every addition is a metadata field with a JSON Schema and a contract test; no named-service code.
- UX4G components only; keyboard and axe checks per designer.
- Each slice is its own PR; none depends on the wizard except the workflow publication slice.
