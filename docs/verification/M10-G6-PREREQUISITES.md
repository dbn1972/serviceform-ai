# M10 G6 prerequisites — blocker inventory (post-Odisha sample)

**G6 issued = false.** Policy sample from Odisha e-District is on SoT (`e1ffa81` / [#183](https://github.com/dbn1972/serviceform-ai/pull/183)).  
Tip after G6-prereq holds: `aa5f012` / [#184](https://github.com/dbn1972/serviceform-ai/pull/184).  
This inventory records what still blocks human `G6_RELEASE_CERTIFIED` issuance. No statute invented.

| # | Prerequisite | Status | Blocker (actionable) | Invent policy? |
|---|---|---|---|---|
| 1 | Owner policy inputs (Finding M-04) | **RESOLVED (sample)** | Odisha public portal facts applied; DigiLocker/DLT remain `SAMPLE_LAB_*` | No |
| 2 | Golden INT / tenant isolation | **PASS (harness)** | Local INT 24 passed · 6 todo with `SF_M10_OWNER_INPUTS_READY=1` | No |
| 3 | Golden E2E (Playwright) | **PARTIAL** | Health/tenant/ARIA **12 passed**; 7 journeys skipped — M00 shells lack IND-SOC-002 routes (`SHELL_JOURNEY_NOT_IMPLEMENTED`) | No |
| 4 | G5 performance / soak | **SAMPLE_LAB_READY** | Lab load-profile + executed micro-harness (`SF_M10_G5_PERF_READY` with evidence). **Not** a production SLA claim | No |
| 5 | Resilience / backup / restore / rollback | **SAMPLE_LAB_READY** | Lab checklist + executed fixture drill (`SF_M10_RESILIENCE_READY` with evidence). **Not** production restore claim | No |
| 6 | REAL DigiLocker connector | **BLOCKED** | SIMULATED lab unit **66 passed** (non-G6); PRODUCTION needs registrar credentials + registered doc type | No |
| 7 | REAL / SANDBOX payment | **N/A for ₹0 fee; REAL still blocked for general path** | Odisha fee ₹0 → lab skip OK; REAL payment still needs provider credentials for non-zero tenants | No |
| 8 | UX4G a11y / keyboard / responsive / visual | **BIND PREP (journey executed)** | SF-113 re-ran journey a11y **11/11** + gallery **100/100** (`evidence/SF-113-ADR-UX4G/`); `SF_M10_UX4G_READY` still unset pending human R-1/R-2 | No |
| 9 | TSB immutability seal | **LAB_PUBLISH_PATH_SEALED** | SAMPLE_LAB eng + publish-path seal (`lab_eng_sealed` + `lab_publish_path_sealed`); DigiLocker binding **DEFERRED**. G6 gate `tsb_immutability_sealed=false` | No |

## Fail-closed hold suites + schema artifacts

| Suite | Config | Asserts |
|---|---|---|
| G5 perf hold | `tests/performance/m10/` + `load-profile.yaml` | SAMPLE_LAB targets filled; `g5_pass_claimed=false`; execute when `SF_M10_G5_PERF_READY=1` |
| UX4G hold | `tests/ux4g/m10/` | `SF_M10_UX4G_READY` unset → no UX4G PASS claim |
| Resilience hold | `tests/resilience/m10/` + `resilience-checklist.yaml` | SAMPLE_LAB targets filled; `resilience_pass_claimed=false`; execute when `SF_M10_RESILIENCE_READY=1` |
| REAL connector / TSB hold | `tests/integration/m10/g6-connector-hold.test.ts` | SAMPLE_LAB refused in PRODUCTION; G6 seal=false; lab publish-path sealed with DigiLocker DEFERRED |

Evidence packs: `evidence/SF-M10-G6-TODAY/` (shells + golden health + DigiLocker SIMULATED lab); `evidence/SF-114-G5-RESILIENCE-TSB/` (SAMPLE_LAB G5 + resilience + TSB publish-path seal); `evidence/SF-113-ADR-UX4G/` (ADR accept + UX4G journey bind prep).

Planning envelope `SF-M10-PERF` remains **PLANNING** for production dispatch. SAMPLE_LAB lab evidence does not issue G6.

## What still needs USER / ops / credentials for G6

1. REAL DigiLocker registrar credentials + registered doc type (**explicit G6 hold**)  
2. Human SF-15 UX4G bind after R-1 screen-reader + R-2 Figma (automated pack ready)  
3. Human `G6_RELEASE_CERTIFIED` after independent EVD re-bind  
4. PRODUCTION G5/SIT cell + REAL/SANDBOX critical connectors (beyond SAMPLE_LAB lab baselines)  
5. PRODUCTION resilience restore cell (beyond SAMPLE_LAB fixture drill)  
6. CCR to extend FROZEN `SF-CON-PORTAL-PLACEMENT` for PREPROD/PRODUCTION enum (ADR-0007 already ACCEPTED)  
7. PRODUCTION `SF_TRUSTED_PROXY_HOPS` non-loopback values (ADR-0008 ACCEPTED; hops not invented)  

## Workstream 5 / SF-113 / SF-114 updates

- ADR-0007 / ADR-0008: **ACCEPTED** 29 Nov 2026 Asia/Calcutta (owner non-DigiLocker complete-all). See
  [`g6-prep/ADR-0007-0008-OWNER-ACCEPT-READINESS.md`](./g6-prep/ADR-0007-0008-OWNER-ACCEPT-READINESS.md).
  FROZEN placement PREPROD/PRODUCTION enum still needs a CCR. PRODUCTION hop CIDRs still OWNER_REQUIRED.
- UX4G journey bind prep: [`SF-15-UX4G-READY-BIND-PREP.md`](./SF-15-UX4G-READY-BIND-PREP.md) +
  `evidence/SF-113-ADR-UX4G/` (executed). Flag unset.
- SAMPLE_LAB G5 + resilience + TSB publish-path: `evidence/SF-114-G5-RESILIENCE-TSB/` (SF-114 / #296).
- Still agent-prep: [`g6-prep/REAL-CONNECTOR-SWITCH-CHECKLIST.md`](./g6-prep/REAL-CONNECTOR-SWITCH-CHECKLIST.md),
  [`g6-prep/OWNER-BLOCKERS.md`](./g6-prep/OWNER-BLOCKERS.md), `evidence/SF-WS5-G6-PREP/`

## Explicit non-claims

CERTIFIED=false · G6=false · g6_issued=false · self_certified=false · production DigiLocker=false ·
production G5 SLA=false · production resilience=false · `tsb_immutability_sealed=false` ·
`SF_M10_UX4G_READY` unset
