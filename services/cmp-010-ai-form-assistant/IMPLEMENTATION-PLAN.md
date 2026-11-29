# SF-M12-001 CMP-010 AI Form Assistant: first M12 slice

Status: **DEVELOP complete (builder)**. **Not VERIFIED. Not CERTIFIED. Not G4/G6.**

| Field | Value |
|---|---|
| Task | SF-M12-001 (first bounded M12 slice) |
| Components | CMP-010 (+ shared scaffold for CMP-040–044 catalog) |
| Integrations | INT-012 (AI Gateway → agents → human/deterministic boundary), INT-011 |
| Privilege role | `sf_cmp010_rw` NOLOGIN (ADR-0006 Option A) |
| Schema | `sf_ai_form_assist` |

## Impact plan

- Domain: assistive form sessions (EXPLAIN_FIELD / SUGGEST_VALUE / FORM_HELP). No named service/tenant branching; no statutory decisions.
- Data: `assist_session` (advisory CHECKs), idempotency, SF-CON-OUTBOX tables.
- APIs/events: component-local OpenAPI/AsyncAPI under `contracts/`. Shared frozen contracts unchanged.
- Tenancy/authz: tenant from server context; OPA PEP; FORCE RLS; privilege role not owner/BYPASSRLS.
- Model path: CMP-039 only via `@serviceform/ai-assistants` port; SIMULATED in this slice.
- DigiLocker: out of scope.
- Rollback: migration down drops schema objects, retains role.
