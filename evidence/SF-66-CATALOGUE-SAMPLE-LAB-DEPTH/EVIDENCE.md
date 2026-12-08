# SF-66 — SAMPLE_LAB catalogue pack depth (full lab-offer expansion)

**Stamp:** `CERTIFIED=false` · `G6=false` · `self_certified=false`  
**Connectors:** DigiLocker / SMS / Payment remain **SIMULATED** (no REAL)  
**Policy:** SAMPLE_LAB DUMMY sample parameters only — not statute / not production policy  
**Golden:** Residence (`IND-SOC-002`) remains the only PUBLISHED catalogue version

## What changed

Citizen SAMPLE_LAB placement expanded from **13 → 214** lab offers by placing every existing Certificate / Birth / Licence / Permit DRAFT stub+pack that already carries SAMPLE_LAB DUMMY owner-config:

| Slice | Count | Lab status |
| --- | ---: | --- |
| Certificate universe | 158 | 1 PUBLISHED (Residence) + 157 DRAFT DUMMY lab-offers |
| Birth Registration exception | 1 | DRAFT DUMMY lab-offer (`IND-CIV-001`) |
| Licence + Permit | 55 | DRAFT DUMMY lab-offers |
| **Total lab offers** | **214** | Authorable packs + placement + TSB pins + overlays |

Workflow rows for the prior 13 remain in `workflow.json`; additional catalogue ids synthesize the shared case-sequencing graph via `SimulatedWorkflowPublication.workflowFor` (no invented per-service statute graphs).

## Wiring

| Path | Role |
| --- | --- |
| `scripts/catalogue/generate-sample-lab-offers.mjs` | Regenerator (preserves prior TSB/form pins) |
| `packages/service-templates/src/catalogue/sample-lab-lab-offer-ids.json` | Canonical 214-id list |
| `packages/service-templates/src/lab-offer.ts` | Imports generated id list |
| `fixtures/lab/platform/placement.citizen.json` | 214 citizen offerings |
| `fixtures/lab/platform/published-bindings.json` | SIMULATED TSB pins (DRAFT forms except Residence) |
| `fixtures/lab/platform/issuance.json` | SIMULATED credential_template rows per TSB |
| `fixtures/lab/platform/tenant-overlays/<tenant>/*.json` | SAMPLE_LAB LGD jurisdiction overlays (213 stubs) |
| `apps/api/src/platform/workflow.ts` | Shared-graph synthesis for unlisted catalogue ids |

## Honesty

- Fee/eligibility/evidence/service_time: **SAMPLE_LAB DUMMY** / sample-parameter labels only.
- Pack `citizen_offerable=false` on Licence/Permit pin-demos = no statute claim; SAMPLE_LAB placement may still bind DUMMY.
- DigiLocker / SMS / Payment: **SIMULATED**.
- `CERTIFIED=false` · `G6=false` · no DigiLocker REAL.
- Owner statute still required for any non-lab / production PUBLISH beyond Residence.

## Executed checks

```text
pnpm exec vitest run \
  packages/service-templates/test/lab-offer-sample-data.test.ts \
  packages/service-templates/test/catalogue.test.ts \
  apps/web-citizen/test/catalogue.test.ts \
  apps/web-citizen/test/m11-income-gated.test.ts \
  apps/api/test/platform-lab-workflow.test.ts \
  packages/m10-sample-lab/test/licence-permit-pin-demos.test.ts \
  packages/m10-sample-lab/test/appointment-catalogue.test.ts \
  packages/m10-sample-lab/test/m08-ops-catalogue.test.ts \
  packages/m10-sample-lab/test/fee-catalogue.test.ts \
  apps/api/test/scheduler-lab.test.ts \
  apps/api/test/payment-lab.test.ts
```

Result: **all passed** (685 + 22 = 707 tests across those files).

## CI rematch (tip after 19685fb6)

Failed checks on `19685fb6`:

1. **format** — Prettier on `IND-AGR-010.json` overlay (expanded arrays) + regenerated id JSON.
2. **web shells smoke** — `platform-lab.sh` timed out on `/health/ready` (~60s) because
   `composeLabWorkflow.start()` published a distinct workflow version for each of 214 bindings
   **before** `app.listen()`.

Fix:

- Shared `workflow_version_id` (`0d15ba00-001d-…001d`) across all SAMPLE_LAB pack-depth bindings.
- Deduplicate workflow seed + graph-hash validation by workflow pin / graph_hash.
- Prettier on overlays / generated id list.

Host still places all 214 catalogue ids; Residence remains sole PUBLISHED catalogue version.

## Recommended gate

Design/Develop complete for SAMPLE_LAB pack-depth lab-offer expansion. **Not** VERIFIED/CERTIFIED. `CERTIFIED=false`. `G6=false`.
