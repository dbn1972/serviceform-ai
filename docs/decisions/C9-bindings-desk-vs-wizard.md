# C9 — Admin Bindings desk or the Studio new-service wizard?

Status: **ACCEPTED** — Debabrata Nayak (owner), 1 December 2026 Asia/Calcutta.  
Accepted option: **(c) Admin desk = checker actions only** (publish, seal, list). **Create bindings only in Studio** (wizard B1). Do **not** build twelve Admin pin pickers.  
Related: UAT A12 / C9, design note B1, CMP-052, CMP-051.

## Decision record

| # | Decision |
|---|----------|
| C9-1 | Keep Admin Bindings for checker actions only. |
| C9-2 | One creation path (Studio); no second Admin create path. |
| C9-3 | Studio designer (maker) creates; Admin checker publishes. |

## Engineering

- Already the safe lab state (`apps/web-admin/components/BindingDesk.tsx`). Confirmed under this acceptance — no twelve pin pickers added.

## Non-claims

Not VERIFIED / CERTIFIED / G6. B1 wizard completion remains separate work.
