# A18 — Server-side Studio draft list

Status: PROPOSED. A shared list is blocked on a CMP-033 contract change. Related: CMP-033, CMP-051.

## Finding

CMP-033 exposes `POST /metadata/documents`, `GET /metadata/documents/{id}` and `PATCH` plus the
lifecycle routes (`services/cmp-033-metadata/src/routes/`). There is **no list endpoint**. The
Studio hubs for Forms, Workflows, Rules, Fees, SLA, Evidence and Credentials therefore keep a
browser-local list of ids (`apps/web-studio/lib/recent-drafts.ts`). A colleague or a checker cannot
find a draft without its id.

The contract is FROZEN, so a list endpoint needs a Contract Change Request. Nothing was added
beside the contract and no cross-component SQL was written to work around it.

## Minimal stub done now

The open-draft card says plainly that the list is this computer only, that colleagues' drafts are
not listed, and that a shared list is planned.

## Proposed CCR (CMP-033)

`GET /metadata/documents?kind=&status=&limit=&cursor=`:

- Tenant-scoped by RLS; OPA action `METADATA_DOCUMENT_LIST` (read-only) for Studio designer and
  checker roles.
- Response items: `document_id`, `kind`, `document_key`, `status`, `aggregate_version`,
  `payload_hash`, `title` (a bounded projection, never the whole payload), `created_by` (actor id),
  `updated_at`.
- Keyset pagination on `(updated_at, document_id)`; max page 50.
- Owner display name resolved separately through the tenant user directory (CMP-004), not stored
  on the document.
- No payload in the list; opening a draft still uses GET by id.

## Studio changes after the CCR

Replace the local list with a table (title, kind, owner, status, last edited, Open), filter by kind
per hub, keep the browser list only as an offline fallback label "this computer". Plain-language
errors use `ErrorAlert` like the publish steps.

## Tests

Contract test for the new operation; OPA allow/deny tests; tenant-negative test (other tenant's
drafts never appear); pagination test; Studio component tests for 403/404/500.
