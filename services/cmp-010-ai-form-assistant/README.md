# CMP-010 AI Form Assistant

M12 first bounded slice. Assistive form field explanation and value suggestions
(Eng CMP-010). **All model calls go through CMP-039 via `@serviceform/ai-assistants`
`AiGatewayPort`.** Outputs never establish eligibility, approve/reject, waive fees,
or change case state.

## INT-012

```
CMP-039 AI Gateway → CMP-010 Form Assistant → human / GoRules decision boundary
```

Every response carries `advisory_only=true`, `statutory_decision=false`, and
`authoritative_decision_by_this_component=false`.

## Interfaces (component-local)

- `POST /v1/form-assist/sessions` (Idempotency-Key) — create assist session bound to
  published form version + field code
- `POST /v1/form-assist/sessions/{id}/invoke` — EXPLAIN_FIELD | SUGGEST_VALUE | FORM_HELP
- `GET /v1/form-assist/sessions/{id}` — read assistive result + provenance (hashes/pins only)

## Controls

| Control | Where |
|---|---|
| Models only via CMP-039; no provider SDK in source | `ports/gateway.ts`, contract tests |
| Decision boundary (Constitution #20) | `@serviceform/ai-assistants`, domain guard, DB CHECKs |
| Tenant from host context only; tenant headers refused | `context.ts` |
| OPA PEP fail-closed default | `authz.ts` |
| No PII in logs (prompt/output text not stored) | service + migration |
| SIMULATED gateway for SAMPLE_LAB | `SimulatedAiGateway` |

## Non-goals (this slice)

- Host mount (`apps/api`)
- CMP-040–044 full services (catalogued in shared package only)
- DigiLocker REAL
- CERTIFIED / G4 / G6 claim
