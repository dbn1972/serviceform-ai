# SF-114 — SAMPLE_LAB G5 PERF + resilience + TSB lab publish-path seal

**Stamp:** `CERTIFIED=false` · `G6=false` · `self_certified=false` · DigiLocker binding **DEFERRED** · `lab_eng_sealed=true` · `lab_publish_path_sealed=true` · `tsb_immutability_sealed=false`  
**Owner authorization:** Debabrata directed non-DigiLocker closure (SAMPLE_LAB lab targets + executed evidence).  
**Runner:** `scripts/g6-prep/run-sample-lab-g5-resilience.sh`

## Scope

| Stream | Outcome | Production claim? |
|---|---|---|
| G5 PERF | SAMPLE_LAB load-profile filled; micro-soak executed; `SF_M10_G5_PERF_READY=1` with evidence | **No** (`g5_pass_claimed=false`, `production_sla_claim=false`) |
| Resilience | Lab RTO/RPO + backup/restore/rollback drill executed; `SF_M10_RESILIENCE_READY=1` with evidence | **No** (`resilience_pass_claimed=false`) |
| TSB seal | Lab eng + publish-path sealed; DigiLocker DEFERRED | G6 gate `tsb_immutability_sealed=false` |

## Executed checks (this pack)

| Suite | Result | Artifact |
|---|---|---|
| G5 hold + execute (`SF_M10_G5_PERF_READY=1`) | **10 passed · 1 skipped** | `logs/g5-execute.log`, `junit/g5-execute.xml`, `results/g5-lab-result.json` |
| Resilience hold + execute (`SF_M10_RESILIENCE_READY=1`) | **10 passed · 1 skipped** | `logs/resilience-execute.log`, `junit/resilience-execute.xml`, `results/resilience-lab-result.json` |
| m10 TSB seal unit | **5 passed** | `logs/tsb-seal-unit.log` |
| API TSB seal lab | **6 passed** | `logs/tsb-seal-api.log` |
| G6 connector hold | **3 passed · 2 todo** (DigiLocker + UX4G remain) | `logs/g6-connector-hold.log` |

## Lab targets (not production SLA)

| Metric | Target | Measured (see results JSON) |
|---|---|---|
| p95_latency_ms | 250 | see `results/g5-lab-result.json` |
| sustained_rps | 50 | see `results/g5-lab-result.json` |
| soak_duration_minutes | 1 (evidence micro-soak 5s) | `soak_seconds` in result |
| error_budget_percent | 1.0 | measured error rate |
| rto_minutes | 15 | restore_duration_ms ≪ budget |
| rpo_minutes | 5 | fixture snapshot RPO ≈ 0 |

## Dual TSB flags (honesty)

| Flag | Value |
|---|---|
| `lab_eng_sealed` | true |
| `lab_publish_path_sealed` | true |
| `digilocker_binding` | DEFERRED |
| `tsb_immutability_sealed` (G6) | **false** |
| CERTIFIED / G6 | **false** |

## Explicit non-claims

- No DigiLocker REAL
- No production G5 SLA / soak cell claim
- No production resilience / REAL restore cell claim
- No `G6_RELEASE_CERTIFIED` / CERTIFIED
- Agents do not self-certify

## Commit

See `code-sha.txt` (updated on each evidence run; tip SHA after merge recorded in PR).
