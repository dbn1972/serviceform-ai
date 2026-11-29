# M11 Income (IND-SOC-031) — SAMPLE_LAB config-reuse + SF-33 SAMPLE_LAB closed

**Stamp:** `SAMPLE_LAB` · DigiLocker **SIMULATED** · `CERTIFIED=false` · `G6=false` · `self_certified=false` · `TSB_seal(G6)=false`  
**SF-33 SAMPLE_LAB:** **CLOSED** with owner-authorized SAMPLE_LAB DUMMY package (`OWNER_AUTHORIZATION.md`).  
Statutory / non-DUMMY **PUBLISH** remains blocked (DUMMY ≠ Act).

## What this proves

Income Certificate can be authored as a **second service** through Studio metadata + pin graph **without** a bespoke `services/**` backend. Maturity stays `SAMPLE_LAB_STUB` / version `DRAFT`. Lab placement may lab-offer the DRAFT form with **SAMPLE_LAB DUMMY** params (fail-closed outside SAMPLE_LAB). This is **not** a PUBLISHED statutory offering.

## Dry-run / lab path (Studio → TSB pin graph → portal)

| Step | Surface | Artefact / action |
|---|---|---|
| 1 | Studio template | `/templates/ind-soc-031.income-certificate` |
| 2 | Forms designer | `/forms/designer?template=ind-soc-031.income-certificate` |
| 3 | Rules / Workflow | `/rules`, `/workflows` (DUMMY advisory / Temporal shell) |
| 4 | Fee / SLA / Evidence / Credential | Designer starters `ind-soc-031-*` (SAMPLE_LAB DUMMY) |
| 5 | Freeze + approve | CMP-033 → CMP-051 maker-checker (see `maker-checker-dry-run.yaml`) |
| 6 | TSB pin graph (lab) | `tsb-dry-run-fixture.json` — **not** G6-sealed; DUMMY policy resolved |
| 7 | Portal lab-offer | Placement binds DRAFT form (`fixtures/lab/platform/placement.citizen.json`) |

## Files

| File | Role |
|---|---|
| `OWNER_AUTHORIZATION.md` | Owner Debabrata authorization of SAMPLE_LAB DUMMY as SF-33 |
| `sf33-sample-lab-policy-package.json` | Machine-readable closed SAMPLE_LAB policy package |
| `POLICY_INPUT_REQUIRED.md` | Inventory — SAMPLE_LAB slots RESOLVED (DUMMY) |
| `SF33_PUBLISH_BLOCKER.md` | Lab gate CLOSED; statutory PUBLISH still BLOCKED |
| `sf33-publish-gate.json` | Machine-readable publish gate (honesty stamps) |
| `PLATFORM_REUSE_GAP_LIST.md` | Config-only reuse; no `services/**` backend |
| `tsb-dry-run-fixture.json` | Sample TSB pin graph (DRAFT / DUMMY / SF-33 closed) |
| `maker-checker-dry-run.yaml` | Maker ≠ checker lab DUMMY package approval |
| `tenant-overlay.sample-lab-dummy.yaml` | SAMPLE_LAB DUMMY overlay (not Act citation) |
| `path-checklist.md` | Operator checklist for the lab proof |

## Honesty gates

- Do **not** invent Income Act sections or present DUMMY as real statute.
- Do **not** mark version `PUBLISHED` or maturity `SAMPLE_LAB_PUBLISHED` for statutory offer.
- DigiLocker / SMS / Payment remain **SIMULATED** / deferred — DigiLocker REAL out of scope.
- Agents do not self-certify.
