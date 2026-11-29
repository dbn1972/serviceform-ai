# `@serviceform/ai-assistants`

Shared M12 scaffold for AI assistants and agents (CMP-010, CMP-040–044) on INT-012.

## Rules (Architecture Constitution #20, AI-GOVERNANCE.md)

- All model calls go through CMP-039 (`AiGatewayPort`). No provider SDK in callers.
- Outputs are **assistive only**: `advisory_only=true`, `statutory_decision=false`,
  `authoritative_decision_by_this_component=false`.
- AI may explain, draft, extract, summarize, suggest, generate tests, and assist
  officials. Deterministic rules (GoRules) and authorized humans remain authoritative
  for eligibility, approval, rejection, penalties, and entitlements.
- DigiLocker REAL work is out of scope for this package.

## INT-012 seam

```
CMP-039 AI Gateway  →  M12 agent (this package + owning service)  →  deterministic/human decision boundary
```

The agent never closes that boundary. Callers must treat every envelope as advisory.

## Non-goals

- Full CMP-040–044 service implementations (later M12 slices)
- REAL/SANDBOX provider adapters
- CERTIFIED / G4 / G6 claims
