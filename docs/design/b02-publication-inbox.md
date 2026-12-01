# B2 — Publication inbox with review diff

Status: PROPOSED. Related: B1, CMP-051 maker-checker, CMP-052 versioning, CMP-033, ADR-0005.

## Today

Studio Publication desk and Admin Reviews take a pasted request id (helper text now says an inbox is
planned). A field-level diff exists only on the template detail page.

## Proposed shape

- **Inbox**: pending CMP-051 requests for the tenant: subject, kind, maker, submitted time, reason,
  age. Needs a list-by-status read on CMP-051 (not in the current contract: CCR).
- **Diff**: for the request's subject, compare the proposed binding version to the current one,
  pin by pin. For changed pins, load both CMP-033 documents and show a kind-specific diff:
  form fields added, removed or changed; rule table rows; workflow nodes and paths; fee lines.
  The diff is computed in a pure function in `packages/studio-designers` (no network), fed by two
  reads, so it is testable without a database.
- **Impact**: "In-flight cases keep their pins" is stated on every review (Constitution #9).
  Count of open cases on the old binding comes from a CMP-015 aggregate read (counts only).
- **Decision**: approve or reject with a required comment; a different principal from the maker
  (enforced by CMP-051; the UI only explains it).
- **History**: past decisions with decider, time and comment from CMP-051 plus the CMP-031 ledger.

## Slices

1. Pure diff library with unit tests per kind.
2. Review page for one request id using the diff (works today; id still typed or linked).
3. CMP-051 list endpoint (CCR), then the inbox.
4. In-flight impact count.

## Tests

Diff unit tests; OPA tests that a checker cannot act on the maker's own request and cannot see other
tenants' requests; component tests for the 400/403/404/500 plain-language alerts already added.
