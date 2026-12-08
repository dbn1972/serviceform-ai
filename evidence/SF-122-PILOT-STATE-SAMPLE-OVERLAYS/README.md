# SF-122 Pilot state SAMPLE_LAB_DUMMY overlays — evidence

**Stamp:** `SAMPLE_LAB_DUMMY` · `CERTIFIED=false` · `G6=false` · `self_certified=false` · DigiLocker **SIMULATED**  
**Pilot LGD state code:** `LGD-S-01` (config only — no place names in domain logic)  
**Scope:** Certificate packs (158) + reusable SAMPLE_LAB_DUMMY defaults; Residence remains sole PUBLISHED

## What was verified (executed)

| Check | Result |
| --- | --- |
| `packages/service-templates/test/pilot-state-overlay.test.ts` | PASS (4) |
| `packages/service-templates/test/catalogue.test.ts` | PASS (439) |
| `packages/service-templates/test/jurisdiction-scope.test.ts` | PASS (3) |
| `packages/service-templates/test/lab-offer-sample-data.test.ts` | PASS (217) |
| `apps/web-admin/test/markup.test.tsx` | PASS (12) |
| `apps/web-citizen/test/catalogue.test.ts` | PASS (3) |
| `apps/web-citizen/test/m11-income-gated.test.ts` | PASS (3) |

Artifacts: `junit/unit.xml`, `logs/unit.log`.

## Capabilities under test

- Finalized pilot overlay `templates/certificate-packs/sample-lab-dummy/pilot-state/LGD-S-01.json` (fee / eligibility / evidence / SLA + jurisdiction scope)
- Resolve merge: defaults → pilot → per-id → tenant/TSB overlay
- `clonePilotStateOverlay` / `scripts/catalogue/clone-pilot-state-overlay.mjs` for new LGD state codes
- Admin Bindings desk + `/api/lab/pilot-state-overlays/clone`
- Tenant overlays stamped with pilot fee/eligibility/evidence/SLA (Residence skipped)

## Not claimed

- CERTIFIED / G6 / self-certification
- Real statute / Act–Rules for any stub
- DigiLocker REAL
- Place names hard-coded in domain logic
