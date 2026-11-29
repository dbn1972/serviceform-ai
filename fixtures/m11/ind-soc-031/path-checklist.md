# IND-SOC-031 lab checklist (SAMPLE_LAB) — SF-33 SAMPLE_LAB closed

Use this when walking the M11 second-service config-reuse path. Tick only what was executed.

- [ ] Open Studio template `ind-soc-031.income-certificate` — DRAFT / SAMPLE_LAB_STUB visible
- [ ] Open Forms designer from catalogue row IND-SOC-031
- [ ] Open Fee designer starter `ind-soc-031-dummy` — amount labeled SAMPLE_LAB DUMMY
- [ ] Open SLA designer starter `ind-soc-031-sla` — P15D lab ISO, not statute
- [ ] Open Evidence designer starter `ind-soc-031-evidence` — SAMPLE_LAB_DUMMY_EVIDENCE_ANY
- [ ] Open Credential designer starter `ind-soc-031-credential` — SAMPLE_LAB DigiLocker label · SIMULATED
- [ ] Confirm `OWNER_AUTHORIZATION.md` + `sf33-sample-lab-policy-package.json` present
- [ ] Confirm `fixtures/m11/ind-soc-031/tsb-dry-run-fixture.json` pin graph refs authoring shell
- [ ] Confirm `sf33_owner_policy_inputs_supplied=true` and `sf33_sample_lab_gate=CLOSED`
- [ ] Confirm citizen catalogue lab-offers Income only under `environment_label=SAMPLE_LAB`
- [ ] Confirm version status remains **DRAFT** (no PUBLISHED statutory offer)
- [ ] Confirm `sf33-publish-gate.json` has `sf33_sample_lab_gate=CLOSED`, `statutory_publish=BLOCKED`, `publish_blocker=OWNER_REAL_STATUTE`
- [ ] Confirm `PLATFORM_REUSE_GAP_LIST.md` lists no new `services/**` Income backend
- [ ] Record run tip SHA in `evidence/SF-33-SAMPLE-LAB-POLICY/` — do **not** claim CERTIFIED / G6

**Fail if:** any Act citation invented as real statute, REAL DigiLocker/SMS/Payment wired, or Income marked PUBLISHED as statutory offer.
