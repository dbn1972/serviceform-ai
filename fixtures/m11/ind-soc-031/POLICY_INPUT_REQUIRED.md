# Owner policy inputs — IND-SOC-031 Income Certificate (SF-33 SAMPLE_LAB RESOLVED)

**M11 second-service reuse.** Eng v1.4 example service.

**SF-33 SAMPLE_LAB status: CLOSED** — owner-authorized **SAMPLE_LAB DUMMY** package
(`OWNER_AUTHORIZATION.md`, `sf33-sample-lab-policy-package.json`). Values come from
`templates/certificate-packs/sample-lab-dummy/defaults.json` +
`templates/income-certificate/owner-config.json`. **Not** government statute.
Statutory / non-DUMMY **PUBLISH** remains blocked. DigiLocker stays **SIMULATED**.

| # | Field / section | SAMPLE_LAB status | Value / notes |
|---|---|---|---|
| 1 | `pilot_tenant_id` / cell | **RESOLVED** (DUMMY) | `SAMPLE_LAB_PILOT_CELL` — tenant overlayable |
| 2 | `legal_basis` | **RESOLVED** (DUMMY) | SAMPLE_LAB DUMMY citation — **not** an Act |
| 3 | `eligibility_rules` | **RESOLVED** (DUMMY) | Synthetic summary — **not** statutory thresholds |
| 4 | `evidence_requirements` | **RESOLVED** (DUMMY) | `SAMPLE_LAB_DUMMY_EVIDENCE_ANY` |
| 5 | `fee_schedule` | **RESOLVED** (DUMMY) | ₹9.99 (999 paise) — tenant-overridable |
| 6 | `sla_processing_days` + anchors | **RESOLVED** (DUMMY) | 15 working days — tenant-overridable |
| 7 | `credential_template_id` | **RESOLVED** (DUMMY) | `SAMPLE_LAB_DUMMY_IND_SOC_031_V1` · SIMULATED |
| 8 | `notification_template` | **RESOLVED** (DUMMY) | `SAMPLE_LAB_DLT_PE_ID` — REAL SMS still owner/G6 |
| 9 | Form field set | READY (registry) | Catalogue stub uses Recommended Core Fields only |
| 10 | Studio authoring shell | READY | `templates/income-certificate/` |
| 11 | TSB pin graph (lab) | READY (lab fixture) | `tsb-dry-run-fixture.json` — not G6-sealed |
| 12 | Statutory PUBLISH / non-DUMMY citizen offer | **BLOCKED** | Requires owner **real statute** later; DUMMY ≠ statute |

## Fail-closed behaviour

- `policyInputsPending` cleared by SAMPLE_LAB DUMMY stamps (lab only).
- Maturity remains `SAMPLE_LAB_STUB`; version remains `DRAFT` (not `PUBLISHED`).
- SAMPLE_LAB placement may lab-offer the DRAFT form; runtime refuses DUMMY outside `environment_label=SAMPLE_LAB`.
- Do not claim CERTIFIED, G6, REAL DigiLocker, or citizen-offerable statutory **PUBLISHED**.
