# B12 — Branding

Status: PARTLY DONE (tenant from session). Related: UX4G tenant overlay, `applyTenantOverlay`, CMP-002.

## Done in this change

- The Admin Branding page no longer asks for a tenant id. `GET /api/session` on the Admin BFF now
  returns the session's `tenant_id` (from CMP-004 `identity/me`), and the page uses it read-only.
  Signed-out users see a plain message and the preview button is disabled.
  Tests: `apps/web-admin/test/session-tenant.test.ts`.
- The overlay is still a **preview**: it validates against the UX4G token allowlist and shows the
  scoped CSS. Nothing is saved yet.

## Remaining

1. **Save** the overlay for the session tenant. Needs a home: CMP-002 tenant configuration or a
   CMP-033 `BRANDING` document with maker-checker. No new datastore. Citizen and officer portals
   read the saved overlay at render time. Needs a CCR for the new document kind or CMP-002 field.
2. **Logo upload** within the allowlist: a CMP-013/CMP-032 upload with a restricted policy (PNG or
   SVG sanitised, size cap), referenced by id from the overlay. SVG needs sanitising before use;
   default to PNG until a sanitiser is reviewed.
3. Contrast check on every saved colour pair (`meetsWcagAa` already exists) refused below AA.

Tenant branding stays a **token overlay only**; no arbitrary CSS and no second design system.
