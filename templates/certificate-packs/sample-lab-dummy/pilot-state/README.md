# SAMPLE_LAB pilot-state overlays

**Stamp:** `SAMPLE_LAB_DUMMY` · one pilot LGD state · cloneable · not statute · `CERTIFIED=false` · `G6=false`

| File | Role |
| --- | --- |
| `manifest.json` | Declares default pilot LGD state code (`LGD-S-01`) — no place names |
| `LGD-S-01.json` | Finalized SAMPLE_LAB sample fee / eligibility / evidence / SLA for that pilot |
| `pilot-overlay.schema.json` | Shape for pilot overlays (and clones) |

## Why one pilot

Owner ask: study **one** state for sample fee, eligibility, evidence and SLA, then when a new
state arrives **pull/clone** and modify rates — without hard-coding jurisdiction names in domain
logic and without new backend code for each state.

## Merge order (runtime)

1. Shared `../defaults.json`
2. **Pilot-state overlay** for `manifest.pilot_lgd_state_code` (this folder)
3. Per-catalogue-id `owner-config.json`
4. Tenant / TSB overlay (`../tenant-overlay.schema.json`)

Residence (`IND-SOC-002`) keeps its separate PUBLISHED SAMPLE_LAB package and remains the only
PUBLISHED golden. Other certificates stay DRAFT / SAMPLE_LAB_DUMMY.

## Clone a new state

```bash
node scripts/catalogue/clone-pilot-state-overlay.mjs \
  --from LGD-S-01 \
  --to LGD-S-02 \
  --districts LGD-D-0201,LGD-D-0202 \
  --municipalities LGD-U-020101,LGD-U-020102 \
  --apply-tenant 0d15ba00-0001-4000-8000-0d15ba0000d1
```

Or call `@serviceform/service-templates/sample-lab-dummy-resolve` → `clonePilotStateOverlay(...)`.

Then edit the new `LGD-S-02.json` (and/or tenant overlays) fee / eligibility / evidence /
`service_time` as needed. Still SAMPLE_LAB_DUMMY until owner supplies real statute.
