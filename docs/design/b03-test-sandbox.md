# B3 — End-to-end test sandbox for draft services

Status: PROPOSED, needs an ADR before code. Related: CMP-015, CMP-016, CMP-017, CMP-022, CMP-045, CMP-052.

## Goal

Run a draft service (form, rules, workflow, fee, evidence) with synthetic answers, step through the
officer desks and see the issued credential, without publishing and without touching live analytics.

## Constraints

- No new database or infrastructure service. Published versions stay immutable.
- Synthetic data only; no real person data; no PII in fixtures.
- A sandbox case must never reach a citizen's real list, real notifications, payments, DigiLocker or
  the analytics projection used for live reporting.

## Options (decision for the ADR)

| Option | Idea | Concern |
|--------|------|---------|
| A. Sandbox tenant | A second tenant per live tenant, RLS-isolated, with its own bindings pinned to draft versions. | Draft versions are not PUBLISHED, so the pin rules need an explicit sandbox exception. Tenant-per-sandbox management load. |
| B. Sandbox mode flag on the case | `execution_mode = SANDBOX` on CMP-015 cases and tasks; consumers filter it out. | Every consumer (CMP-035 search, CMP-045 analytics, CMP-025 notifications) must honour the flag; one miss leaks data. |
| C. Simulation in memory | Run the workflow graph and rules in a pure simulator and show a trace. | Not end-to-end; does not exercise OPA, RLS or tasks. |

An engineering view: A isolates by construction (RLS) and is the safest default; C is the cheapest
first slice and is useful on its own as a "dry run" trace.

## Slices

1. Dry-run trace (option C): rules and workflow graph against sample answers, per-node outcome.
2. ADR choosing A or B and the draft-pin rule.
3. Sandbox runner using the chosen isolation, with a visible "SANDBOX" banner on every desk.

## Tests

Tenant-negative and leakage tests: sandbox cases absent from live search, analytics, notifications
and citizen lists; sandbox principals cannot read live cases.
