# M10 G6 recommendation — POLICY sample resolved · G6 **not issuable yet**

**Disposition: `SF_M10_EVD_PASS_POLICY_RESOLVED_G6_HOLD`**

Independent evidence note after human authorization to use a **public state reference** (Odisha e-District Resident Certificate, https://edistrict.odisha.gov.in/) as sample owner input for IND-SOC-002.

This record does **not** issue G6, CERTIFIED, or RELEASE CERTIFIED. `recording_agent_self_issued=false`.

| Field | Value |
|---|---|
| Module | M10 Golden Residence Certificate (IND-SOC-002) |
| Sample state | Odisha (`IN-OD`) |
| Public portal | https://edistrict.odisha.gov.in/ |
| Policy inventory | Resolved in `fixtures/golden/ind-soc-002/` (see `SOURCE_PROVENANCE.md`) |
| Local INT (owner ready) | **24 passed · 6 todo** (`SF_M10_OWNER_INPUTS_READY=1`; includes G6 connector holds) |
| Recommended result | **Hold G6 issuance** — policy sample unblocks metadata golden path; production G6 still blocked |
| `G6_ISSUED` / `gate_issued` | **false** |
| CERTIFIED / self_certified | **false** |

## What was resolved from the public portal

| Input | Odisha portal fact |
|---|---|
| Eligibility | ≥1 year continuous residence in concerned Tahasil (+ published relaxations) |
| Fee | No Government Service charge (₹0) |
| SLA | 10 working days |
| Evidence list | Published any-one/more document list |
| Department / authority class | Revenue & Disaster Management / Tahasildar |

DigiLocker doc type and DLT PE-IDs remain **`SAMPLE_LAB_*`** (not published on the portal).

## Holds blocking human G6 issuance

See inventory: [`M10-G6-PREREQUISITES.md`](./M10-G6-PREREQUISITES.md).  
Today’s scaffolding evidence: `evidence/SF-M10-G6-TODAY/` (shell a11y 20/20, golden health 12 + 7 journey skips, DigiLocker SIMULATED 66 — **not** G6).

1. **G5 performance / soak** — SAMPLE_LAB lab targets + executed micro-soak (`SF_M10_G5_PERF_READY` with evidence). **Production** PERF/SIT cell + REAL/SANDBOX connectors still required for G6  
2. **Resilience / backup-restore / rollback** — SAMPLE_LAB checklist + executed fixture drill (`SF_M10_RESILIENCE_READY` with evidence). **Production** restore cell still required for G6  
3. **REAL DigiLocker** — SIMULATED lab only; registrar credentials + doc type still required (**blocking**)  
4. **UX4G journey** — shell bar PASS; IND-SOC-002 screens + `SF_M10_UX4G_READY` still required  
5. Studio **G6 immutability seal** (`tsb_immutability_sealed`) remains false until REAL DigiLocker/DLT + human G6. SAMPLE_LAB publish-path seal (`lab_publish_path_sealed`) is proven with DigiLocker **DEFERRED**  
 

## Certification stance

CERTIFIED=false · G6=false · g6_recommended_for_issuance=false · g6_issued=false · policy_sample_resolved=true · self_certified=false  

When holds 1–5 clear, EVD may re-bind and recommend `G6_RELEASE_CERTIFIED`; only a human may issue.
