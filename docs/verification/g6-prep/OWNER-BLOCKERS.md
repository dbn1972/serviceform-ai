# Owner blocker list — Workstream 5 / SF-2 G6 prep

**Agents prepare wiring and harnesses only. Humans clear these before G6 conversation.**  
**CERTIFIED=false · G6=false · DigiLocker/SMS/Payment REAL=false**

| ID | Blocker | Owner action | Agent-prep artifact | Cleared? |
|---|---|---|---|---|
| OB-01 | ADR-0007 PROPOSED | Accept D-1…D-4 or direct alternative; human Status edit | [`ADR-0007-0008-OWNER-ACCEPT-READINESS.md`](./ADR-0007-0008-OWNER-ACCEPT-READINESS.md) | **Yes** (ACCEPTED 29 Nov 2026 Asia/Calcutta; Debabrata non-DigiLocker complete-all). CCR still required to extend FROZEN placement enum for PREPROD/PRODUCTION |
| OB-02 | ADR-0008 PROPOSED | Accept D-1…D-3; supply PRODUCTION BFF hop CIDRs | Same + `trusted-proxy.adr0008.env.stub` | **Partial** — D-1…D-3 **ACCEPTED** 29 Nov 2026; PRODUCTION hop CIDRs still ops-required (not invented); N-3 still PROPOSED |
| OB-03 | REAL DigiLocker | Registrar credentials + registered doc type (not SAMPLE_LAB_*) + REAL adapter host mount | [`REAL-CONNECTOR-SWITCH-CHECKLIST.md`](./REAL-CONNECTOR-SWITCH-CHECKLIST.md) §1 | **No** (explicitly out of scope for SF-111) |
| OB-04 | REAL SMS/OTP | SMS/DLT credentials + templates + REAL OTP binding; SEC after ADR-0008 | Checklist §2 + `sms-otp.real.env.stub` | **No** |
| OB-05 | Payment REAL | PSP credentials + HubPsp host mount (SF-M06-005); SANDBOX then REAL | Checklist §3 + `payment.real.env.stub` | **No** |
| OB-06 | G5 PERF | Authorize PERF/SIT cell + fill `tests/performance/m10/load-profile.yaml` numbers; set `SF_M10_G5_PERF_READY=1` only then | Hold suite + harness runner | **SAMPLE_LAB yes** (lab targets + executed micro-soak; not production SLA) |
| OB-07 | Resilience / backup / rollback | Ops runbook + restore cell + RTO/RPO; set `SF_M10_RESILIENCE_READY=1` only then | `tests/resilience/m10/*` scaffolds | **SAMPLE_LAB yes** (lab drill; not production restore) |
| OB-08 | TSB immutability seal (G6 gate) | Seal after REAL DigiLocker/DLT; lab_eng_sealed ≠ G6 seal | `g6-connector-hold.test.ts` | **Lab publish-path sealed**; G6 gate still **No** (DigiLocker DEFERRED) |
| OB-09 | UX4G READY bind (SF-15) | Human UX4G journey evidence pack + `SF_M10_UX4G_READY` | [`SF-15-UX4G-READY-BIND-PREP.md`](../SF-15-UX4G-READY-BIND-PREP.md) + [`UX4G-SCREEN-READER-SMOKE-CHECKLIST.md`](../UX4G-SCREEN-READER-SMOKE-CHECKLIST.md) | **Bind prep** — automated journey evidence re-executed under SF-113; flag not self-certified; R-1 screen-reader + R-2 Figma remain human |
| OB-10 | Human G6 issuance | Independent EVD re-bind then human `G6_RELEASE_CERTIFIED` | Agents recommend hold only | **No** (DigiLocker still blocks G6) |

## Related program holds (not invented here)

- **SF-33** IND-SOC-031 SAMPLE_LAB policy inputs (Income statute) — Workstream 4  
- **SF-20** Postgres 16→18 Dependabot hold  

## What agents already cleared (prep + SAMPLE_LAB lab evidence)

- Fail-closed G5 / resilience / connector hold suites
- SAMPLE_LAB G5 load-profile + executed micro-soak (`evidence/SF-114-G5-RESILIENCE-TSB/`) — **not** production SLA
- SAMPLE_LAB resilience backup/restore/rollback fixture drill — **not** production restore
- SAMPLE_LAB TSB publish-path seal (`lab_publish_path_sealed`); DigiLocker binding DEFERRED; G6 seal gate remains false
- REAL switch checklist + env **name** stubs (no secret values)
- ADR-0007 / ADR-0008 owner-directed ACCEPTED (29 Nov 2026 Asia/Calcutta; SF-113)
- UX4G journey bind prep evidence (`evidence/SF-113-ADR-UX4G/`); flag unset
- Lab hold evidence pack `evidence/SF-WS5-G6-PREP/` (holds only — not G6)

## Forbidden agent claims

Do not mark DigiLocker REAL (OB-03) or human G6 (OB-10) cleared. Do not claim production G5 SLA or production resilience. Do not claim G6 or CERTIFIED.
OB-01 is cleared by recorded owner accept only. OB-02 accept of D-1…D-3 does **not** invent hop CIDRs.
OB-09 bind prep ≠ setting `SF_M10_UX4G_READY` without human SF-15 decision on residuals R-1/R-2.
