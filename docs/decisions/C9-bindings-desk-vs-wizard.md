# C9 — Admin Bindings desk or the Studio new-service wizard? (owner decision needed)

Status: **OPEN — owner decision required.** A short-term safe state is implemented (below).
Related: UAT A12 / C9, design note B1 (new-service wizard), CMP-052 versioning, CMP-051 maker-checker.

## The defect

The Admin "Create draft binding" button posted `pins: {}`. CMP-052 `parsePins`
(`services/cmp-052-versioning/src/domain/pins.ts`) requires all twelve pins (service, offering,
form, rules, evidence, fee, workflow, sla, access, credential, notification,
authorization_policy), each with a sha256 content hash. An empty set can never succeed, so the
button always failed with `PIN_MISSING`.

## What the lab does now (short-term, no invented hashes)

- The Admin Bindings desk **no longer offers Create draft binding** and has no key/offering/bundle
  fields. A warning explains that a binding must pin every metadata version by hash and that
  bindings are created from Studio: freeze the form, rules or workflow, then Propose for publication.
- The desk keeps the checker-side steps that need only a binding id: Publish (still needs an
  APPROVED CMP-051 request from a different person) and the SAMPLE_LAB lab seal proof.
- A platform refusal with `PIN_MISSING` is shown in plain language and points to Studio. Raw codes
  appear only under Technical details.
- No pin, hash or version reference is ever invented in the UI.
- Code: `apps/web-admin/components/BindingDesk.tsx`; tests in
  `apps/web-admin/test/markup.test.tsx` and `apps/web-admin/test/failure.test.tsx`.

## Decision the owner must make

| # | Question | Options |
|---|----------|---------|
| C9-1 | Is the Admin Bindings desk kept? | (a) Remove it when the wizard (B1) ships; keep only a read-only list of bindings. (b) Keep it and add twelve searchable pin pickers. (c) Keep it only for checker actions (publish, seal). |
| C9-2 | If (b): is a second way to create bindings acceptable? | Two creation paths double the review and test surface and risk divergent readiness checks. |
| C9-3 | Who may create bindings: Studio designer (maker) only, or Admin as well? | Maker-checker still applies to publication. |

## Engineering observation (not policy)

Option (a) or (c) keeps one creation path with one readiness check. Option (b) is the largest piece
of UI and duplicates what the wizard must do anyway. Jurisdiction scope on the same page is
independent of this decision and stays.

## Until the owner answers

Keep the current short-term state. Do not add a pin picker on the Admin desk before B1 is designed.
