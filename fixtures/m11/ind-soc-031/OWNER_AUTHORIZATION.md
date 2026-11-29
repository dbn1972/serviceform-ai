# Owner authorization — IND-SOC-031 SF-33 SAMPLE_LAB DUMMY policy package

**Stamp:** SAMPLE_LAB · DigiLocker **SIMULATED** · **CERTIFIED=false · G6=false · self_certified=false**  
**Owner:** Debabrata Nayak  
**Direction:** complete remaining holds except DigiLocker; close SF-33 for SAMPLE_LAB with labeled DUMMY values  
**Authorized:** 2026-11-29 (Asia/Calcutta)

## What is authorized

Owner authorizes the in-repo **SAMPLE_LAB DUMMY** policy package as the **SF-33 SAMPLE_LAB** policy inputs for Income Certificate (`IND-SOC-031`). Values are synthetic lab placeholders — **not** government statute, Act citations, or production policy.

| Slot | Authorized SAMPLE_LAB_DUMMY value | Source |
|---|---|---|
| Pilot cell | `SAMPLE_LAB_PILOT_CELL` | shared defaults + overlay |
| Legal basis | SAMPLE_LAB DUMMY citation placeholder (not an Act) | `defaults.json` / overlay |
| Eligibility | SAMPLE_LAB DUMMY synthetic summary | `defaults.json` / overlay |
| Evidence | `SAMPLE_LAB_DUMMY_EVIDENCE_ANY` | `defaults.json` / overlay |
| Fee | ₹9.99 (999 paise) · `SAMPLE_LAB_DUMMY_FEE_SCHEDULE` | `defaults.json` / overlay |
| SLA | 15 working days · `APPLICATION_SUBMITTED` | `defaults.json` / overlay |
| Credential / DigiLocker | `SAMPLE_LAB_DUMMY_IND_SOC_031_*` · **SIMULATED** | `owner-config.json` |
| Notifications / DLT | `SAMPLE_LAB_DLT_PE_ID` | `owner-config.json` |

Package refs:

- Shared defaults: `templates/certificate-packs/sample-lab-dummy/defaults.json`
- Per-id overlay: `templates/income-certificate/owner-config.json`
- Tenant overlay: `fixtures/m11/ind-soc-031/tenant-overlay.sample-lab-dummy.yaml`
- Machine package: `fixtures/m11/ind-soc-031/sf33-sample-lab-policy-package.json`

## What is not authorized

- Inventing or citing a real Income Certificate Act / Rules section
- Marking catalogue version **PUBLISHED** as a statutory / production citizen offer
- REAL DigiLocker document types, REAL SMS DLT PE-IDs, or REAL payment credentials
- Claiming **CERTIFIED**, **G6**, or self-certification
- Using SAMPLE_LAB DUMMY outside `environment_label=SAMPLE_LAB` (fail-closed)

## Gate effect

| Gate | After this authorization |
|---|---|
| **SF-33 SAMPLE_LAB** (policy inputs for lab) | **CLOSED** — DUMMY package supplied |
| Config-only proof Studio → TSB → lab-offer | **Allowed** (DRAFT / SAMPLE_LAB_STUB) |
| Statutory / non-DUMMY **PUBLISH** | **Still BLOCKED** — real owner statute required later; DUMMY ≠ statute |

## Non-claims

CERTIFIED=false · G6=false · self_certified=false · DigiLocker REAL out of scope · no invented Act section · Income maturity remains `SAMPLE_LAB_STUB` / version `DRAFT`.
