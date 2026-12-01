# B1 — One-path "New service" wizard (Studio to live service)

Status: PROPOSED. Related: UAT A12, C9, B2; CMP-001, CMP-033, CMP-051, CMP-052, CMP-003.

## Today

- "New service" in Studio offers three static links and only the Residence template.
- A new form freezes in CMP-033, but going live needs a hand-typed TenantServiceBinding id.
  The Studio publish step loads a binding by id and proposes a new version that swaps one pin.
- A fresh lab has zero rows in `sf_versioning.tenant_service_binding`. The Residence binding is
  fixture-only (`published-bindings.json`, `SimulatedPublishedBindingPort`), so loading it in
  Studio returns 404.
- Citizens see only offerings listed in `fixtures/lab/platform/placement.citizen.json`.
  Placement is deployment configuration under ADR-0007 and the FROZEN portal-placement schema.
- CMP-052 `parsePins` needs all twelve pins with sha256 hashes. The Admin desk can no longer create
  empty drafts (C9).

## Proposed shape

A Studio wizard (UX4G stepper, same pattern as the citizen apply stepper):

1. **Catalogue entry**: name, category, jurisdiction scope picked from CMP-003 / LGD master data
   (CMP-034). Writes through CMP-001.
2. **Parts**: form, rules, evidence, fee, SLA, workflow, credential, notification. Each is picked
   from frozen versions (CMP-033 `PUBLISHED`) or created inline by opening the existing designer in
   a return-to-wizard mode. The wizard never edits a frozen version.
3. **Readiness**: a server check that all twelve pins resolve to PUBLISHED versions in the caller's
   tenant, the form compiles against the workflow and rules references, and the fee/evidence
   references exist. Lists what is missing in plain language.
4. **Create binding and request publication**: CMP-052 create (full pins) then CMP-051 create and
   submit. The maker cannot approve.
5. **Checker approval** on the Publication inbox (B2).
6. **Placement**: the approved binding becomes offerable on the citizen portal.

Every step is a metadata write through the owning component. The wizard holds no state of its own
beyond the browser draft; no direct cross-component SQL.

## Open architecture point (blocker for step 6)

Placement is deployment-owned today. "Placement from the database" means a tenant-scoped list of
offerable bindings read at runtime. Options: (a) a CMP-001 or CMP-052 read of published, offerable
bindings per tenant, with the placement file reduced to portal identity and tenant; (b) keep the
file and reload it. (a) changes the meaning of `SF-CON-PORTAL-PLACEMENT` and needs a CCR plus an
ADR-0007 follow-up. Do not start step 6 before that is decided.

## Slices

1. Seed the Residence binding in CMP-052 in the lab so the update path works from the database
   (lab seed only; the fixture port stays for unit tests).
2. Readiness check endpoint and Studio panel (read only).
3. Binding builder with pickers for the eleven non-form pins (searchable lists of PUBLISHED versions).
4. Wizard shell tying steps 1-4 together.
5. Placement (after the CCR).

## Tests

- Unit and contract tests for readiness (missing pin, cross-tenant pin refused, unpublished pin).
- Tenant-negative: a pin from another tenant is never listed or accepted.
- Playwright (acceptance from the brief, no fixture edits and no SQL): designer builds "Senior
  Citizen Bus Pass" (8 fields), a different checker approves, it appears in the citizen catalogue,
  a citizen applies and the case reaches the officer queue. Maker cannot approve own request.

## Not in this slice

No wizard UI was built now. The Admin desk short-term state is in C9.
