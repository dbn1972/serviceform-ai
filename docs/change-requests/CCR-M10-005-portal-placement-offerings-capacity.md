# CCR-M10-005: Raise SF-CON-PORTAL-PLACEMENT offerings capacity

| Field | Value |
|---|---|
| Status | **APPROVED FOR IMPLEMENTATION** under Debabrata Nayak catalogue-depth direction (158/158 Certificate packs + Birth + Licence/Permit SAMPLE_LAB_DUMMY placement; fix schema if CCR allows) |
| Change class | **Additive, non-breaking.** Relaxes `offerings.maxItems` only. Does **not** add PREPROD/PRODUCTION enum values. Does not change citizen tenant derivation, client tenant refusal, or decision_ref |
| Contract | `SF-CON-PORTAL-PLACEMENT` (`contracts/m10/schemas/portal-placement.schema.json`) — FROZEN lock row hash update required |
| Raised by | Catalogue SAMPLE_LAB depth agent (SF-66), tip `da8b755d` diagnosis |
| Related | ADR-0007 D-1; SF-CON-PORTAL-PLACEMENT; `fixtures/lab/platform/placement.citizen.json` |

## Why

SAMPLE_LAB catalogue depth places **214** offerings on the citizen portal placement:

- 158 Certificate-universe packs (SAMPLE_LAB_DUMMY)
- 1 Birth Registration (IND-CIV-001)
- 55 Licence/Permit stubs

`SF-CON-PORTAL-PLACEMENT` previously set `offerings.maxItems: 200`. AJV rejects the placement at
`parsePlacement` / `validatePlacement` with `SF-M10-B: portal placement does not satisfy
SF-CON-PORTAL-PLACEMENT`, which also prevents the platform-lab host from becoming ready
(`/health/ready`). The 200 ceiling was an arbitrary lab-size bound, not a statutory or tenancy
invariant. Caping placement below 200 would drop either certificates or licence/permit offers
contrary to the owner direction to keep **158/158 certificates** lab-exercisable via placement.

## Change

1. `properties.offerings.maxItems`: **200 → 500** (headroom for further SAMPLE_LAB catalogue growth without another CCR for capacity alone).
2. Update `orchestrator/contracts-lock.yaml` `schema_hash` for `SF-CON-PORTAL-PLACEMENT` to the new file SHA-256.
3. Document the CCR in `contracts/m10/README.md`.

## Out of scope

- PREPROD / PRODUCTION environment enum expansion (still CCR-gated per ADR-0007 / contracts README).
- Statutory PUBLISH of DRAFT stubs; DigiLocker REAL; G6; self-CERTIFIED claims.
- Changing placement semantics (`citizen_tenant_derivation`, `client_tenant_input_accepted`, `decision_ref`).

## Verification

- `parsePlacement` accepts `fixtures/lab/platform/placement.citizen.json` (214 offerings) under `LOCAL`.
- `apps/api` platform-lab unit tests green.
- Web shells smoke reaches `http://127.0.0.1:4000/health/ready`.
- `scripts/gates/contracts_lock_gate.py` passes with updated hash.
- `CERTIFIED=false` · `G6=false` · `self_certified=false`.
