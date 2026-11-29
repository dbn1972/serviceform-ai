# SF-15 UX4G READY — owner bind-prep packet (forms surfaces)

**Prepared by agents for the owner. Agents do not bind.**
**`SF_M10_UX4G_READY`: UNSET — owner SF-15** · CERTIFIED=false · G6=false · self_certified=false
**Scope:** shared UX4G forms layer as assembled in citizen apply (IND-SOC-002), the Studio designer
preview, and the officer queue/review. Citizen mobile (Flutter), tenant admin and platform ops are
outside this packet.
**Evidence (re-executed SF-113, 2026-11-29 Asia/Calcutta):** `evidence/SF-113-ADR-UX4G/` · prior
`evidence/SF-P8-A11Y/` (P8-4) · `evidence/SF-WCF-UX4G-READY/` (gallery #275) ·
`evidence/SF-M10-005/` (Phase B journey pack)
**Human script:** [`UX4G-SCREEN-READER-SMOKE-CHECKLIST.md`](./UX4G-SCREEN-READER-SMOKE-CHECKLIST.md)

## 1. The decision

One owner decision: **bind UX4G READY for the forms surfaces above, or decline with reasons.**

Agents have produced every automated artifact they can. Owner directed non-DigiLocker complete-all
on 2026-11-29 Asia/Calcutta (SF-111 / SF-113). That direction **accepts ADR-0007/0008** and
authorizes bind **prep** from executed evidence; it does **not** by itself run NVDA/VoiceOver or
Figma parity. §5 residuals R-1/R-2 remain human. §6 is the checklist to sign before flipping the flag.

## 2. What the flag does today

`tests/ux4g/m10/ux4g-hold.test.ts` is fail-closed: its first test asserts the flag is unset, and a
placeholder runs only when `SF_M10_UX4G_READY=1`. Exporting the variable alone therefore turns CI
red. A bind is a human-authored change that (a) replaces the fail-closed assertion with the
accepted evidence reference, (b) sets the variable where the golden job reads it, and (c) records
the decision in `docs/verification/` and SF-15. **Not done in SF-113** — evidence only.

## 3. Evidence against `specs/design-system.yaml` required_evidence

| Required | Gallery (`pnpm ux4g:forms`, CI `ux4g-forms`) | Journey (`a11y-ux4g-forms-journey`, CI `ui-smoke`) | Status for the bind |
|---|---|---|---|
| storybook_build | Static gallery, not Storybook | — | **GAP** — owner: waive for v1 or require Storybook |
| component_tests | `ui-ux4g` unit tests | — | PASS |
| keyboard_tests | Tab order, skip link, radio arrows, Space toggles | Keyboard-only filing: OTP sign-in, every step, error-summary links, file chooser by Space, declaration, submit. Studio: open template, tab list arrows, preview error summary. Officer: decision reachable | **PASS** (re-run SF-113: 11/11) |
| automated_accessibility | axe WCAG 2.2 A/AA | axe WCAG 2.2 A/AA, 19 live screens × 2 widths (38 runs), 0 violations; heading outline | **PASS** (0 findings) |
| contrast_token_checks | `token-conformance.test.ts` AA matrix | — | PASS |
| responsive_reflow_200_percent | 320 px reflow, 200% text, 1.4.12 spacing | Same three on all 19 live screens | **PASS** |
| forced colours (WCAG 1.4.11 / 2.4.7) | Boundaries; focus on every scene | Boundaries and focus on every tab stop of all 19 screens | **PASS** |
| focus not obscured (2.4.11) | Gallery scenes | Every tab stop on all 19 screens | **PASS** |
| multilingual_truncation | Devanagari scene | Not run in a live journey | **PARTIAL** — see R-4, R-5 |
| visual_regression | 20 baselines, CI-gated (`ux4g:forms` 100/100) | Screenshots per screen as evidence, not gated | **PARTIAL** — see R-7 |
| figma_code_inventory | Code side PASS | — | **HUMAN** — Figma parity |
| manual_screen_reader_smoke | — | ARIA snapshot per screen as a script aid | **HUMAN** — checklist not yet run |

Journey screens (19): citizen apply step 1, step 1 with errors, step 2, step 3, step 3 with errors,
step 3 uploaded, preview, preview with errors, saved notice, status page, My applications; Studio
forms list, designer, preview (desktop, errors, review step, phone); officer queue, officer review.

**SF-113 executed counts:** journey **11/11** · gallery **100/100** · design_system_gate **PASS** ·
hold suite still fails closed with flag unset.

## 4. Defects (historical — already fixed)

| ID | Defect | WCAG | Fix |
|---|---|---|---|
| F-1 | `Ux4gFormStepper` step buttons had no focus indicator under forced colours | 2.4.7 | System `Highlight` outline (P8-4 / #282) |
| H-1 | Focus probe started mid-page | — | Walk from document top (`tests/ux4g/helpers/a11y.ts`) |

No new axe findings on the SF-113 re-run after UX wave1 polish (#286–#289).

## 5. Residuals for the owner

| ID | Residual | Owner action | Blocks bind? |
|---|---|---|---|
| R-1 | Manual screen-reader smoke not run | Run the checklist (NVDA, VoiceOver iOS, TalkBack, Windows contrast theme) | **Yes** |
| R-2 | Figma parity unverified | Design owner compares the coded inventory with the UX4G kit | **Yes** (or explicit waiver) |
| R-3 | No Storybook build | Waive for v1 or require (ADR if waived permanently) | Owner call |
| R-4 | `--ux4g-font-family-base` names no Indic family; webfonts not embedded | Design-system ADR | Owner call |
| R-5 | No live journey in a second language | Run the journey with Hindi labels once R-4 is decided | Owner call |
| R-6 | Citizen mobile (Flutter) has no UX4G journey evidence | Separate pack before G6 | No (outside this scope) |
| R-7 | Live-journey visual regression not CI-gated | Gate journey baselines after chrome settles | No |
| R-8 | UX4G transitions under `prefers-reduced-motion: reduce` | Vendor/design-system (WCAG 2.3.3 AAA) | No |
| R-9 | Accessibility-tree notes L-1…L-5 | Confirm in R-1 | No unless R-1 confirms harm |
| R-10 | Studio e2e specs publish on live IND-SOC-002 offering | Studio spec owner | No (test isolation) |
| R-11 | Next.js 16.4.3 security advisory on first `next build` | Owner release change | No |

## 6. Owner checklist

- [ ] R-1 screen-reader checklist signed PASS (no critical row failed)
- [ ] R-2 Figma parity accepted or waived in writing
- [ ] R-3 Storybook waived for v1 or delivered
- [ ] R-4 Indic font decision recorded (ADR or waiver)
- [ ] CI green on the bind commit: `ux4g-forms`, `ui-smoke` (includes `a11y-ux4g-forms-journey`), architecture gates
- [ ] Hold test updated by a human per §2; decision recorded in SF-15

## 7. What SF-113 did / did not do

**Did:** Re-execute journey + gallery evidence on tip after wave1; record ADR-0007/0008 ACCEPTED under
owner complete-all; refresh this packet and `evidence/SF-113-ADR-UX4G/`.

**Did not:** Set `SF_M10_UX4G_READY`, edit the hold test to pass with the flag, run a screen reader,
compare against Figma, claim CERTIFIED or G6, or invent DigiLocker credentials.
