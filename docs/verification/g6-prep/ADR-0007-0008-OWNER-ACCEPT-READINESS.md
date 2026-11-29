# ADR-0007 / ADR-0008 — owner accept record

**Status of both ADRs: ACCEPTED** (29 November 2026 Asia/Calcutta).  
**CERTIFIED=false · G6=false · self_certified=false · DigiLocker REAL=false · production_idp_claimed=false**

Source ADRs:

- [`docs/adr/ADR-0007-citizen-tenant-context-and-portal-session.md`](../../adr/ADR-0007-citizen-tenant-context-and-portal-session.md)
- [`docs/adr/ADR-0008-trusted-bff-proxy-for-rate-limits.md`](../../adr/ADR-0008-trusted-bff-proxy-for-rate-limits.md)
- Index: [`docs/adr/README.md`](../../adr/README.md)

Related owner task: **SF-15** (Accept ADR-0007, ADR-0008, and UX4G READY bind) · closure stream **SF-113**.

---

## Audit note (owner authority)

Debabrata Nayak directed **non-DigiLocker complete-all** on **2026-11-29 Asia/Calcutta** (SF-111 plan:
complete all remaining holds except DigiLocker). Under that direction, ADR-0007 D-1…D-4 and
ADR-0008 D-1…D-3 are recorded **ACCEPTED** as already written in the ADRs. **No policy invented**
beyond those decisions. DigiLocker REAL credentials, G6 issuance, and CERTIFIED remain out of scope.

| ADR | Accepted decisions | Explicitly not decided here |
|---|---|---|
| ADR-0007 | D-1 portal-bound tenant · D-2 citizen-owner OPA · D-3 opaque sessions · D-4 production unlock | Cross-tenant “all my applications”; FROZEN schema enum CCR for PREPROD/PRODUCTION |
| ADR-0008 | D-1 explicit trusted hops · D-2 BFF observed XFF · D-3 rate-limit on `request.ip` | N-3 product options; invented PRODUCTION hop CIDRs |

---

## ADR-0007 checklist (owner-directed accept)

- [x] Read D-1…D-4 and alternatives; accept as written
- [x] Confirm cross-tenant “all my applications” remains out of scope (separate ADR)
- [x] Confirm PRODUCTION composition is authorized under D-4; FROZEN schema still needs CCR for enum
- [x] Record accept in `docs/adr/README.md` Status column + ADR Status field
- [x] Do **not** treat Keycloak Admin SIM/REST lab UI (#269) as the accept authority (owner direction is)

Host change with this accept: `parsePlacement` no longer hard-refuses PRODUCTION/PREPROD on D-4
alone. Schema validation still rejects PREPROD/PRODUCTION enum values until a CCR extends
`SF-CON-PORTAL-PLACEMENT`.

---

## ADR-0008 checklist (owner-directed accept)

- [x] Approve D-1…D-3 for production
- [ ] Provide non-loopback `SF_TRUSTED_PROXY_HOPS` for PRODUCTION (ops; see stub — **not invented**)
- [ ] Authorize SEC re-verify of F-08 before REAL OTP (independent SEC)
- [ ] Optionally decide N-3 in a follow-up product note (**still PROPOSED**)
- [x] Record accept in ADR Status + README

**Stub:** [`config-stubs/trusted-proxy.adr0008.env.stub`](./config-stubs/trusted-proxy.adr0008.env.stub)

---

## Agent non-actions (still hold)

- Do not invent PRODUCTION BFF hop CIDRs
- Do not mutate FROZEN `SF-CON-PORTAL-PLACEMENT` without a CCR
- Do not set `SF_M10_G5_PERF_READY` or `SF_M10_RESILIENCE_READY` here
- Do not claim DigiLocker REAL, G6, or CERTIFIED
- UX4G READY: bind **prep** only from executed evidence (see SF-15 packet); flag not self-issued as CERTIFIED/G6
