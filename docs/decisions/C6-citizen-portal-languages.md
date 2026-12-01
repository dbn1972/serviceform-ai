# C6 — Languages the citizen portal must support at launch (owner decision needed)

Status: **OPEN — owner decision required.** The portal is English only today (`<html lang="en">`).
Related: UAT B10, CMP-053 Localization Service, CMP-054 UX4G layer, CMP-009 form labels, CMP-025 notifications.

## What exists today

- CMP-053 Localization Service exists as a component; the citizen portal does not use it yet.
- Form labels and help text live inside the published form version (immutable), in one language.
- Notification templates and deficiency/reject wording are SAMPLE_LAB English text in
  `packages/m10-sample-lab`.
- UX4G ships localisation guidance; this repository has not adopted a language switch.

## Decisions the owner must make

| # | Question | Notes |
|---|----------|-------|
| C6-1 | Which languages at launch? | List them. This repository does not assume Hindi, a state language, or any set. |
| C6-2 | Is the set per tenant (state language differs by tenant) or national? | Affects how the switch is configured (tenant overlay vs platform default). |
| C6-3 | Who writes and approves translations of service content, and does a translation need maker-checker like other metadata? | Translations of legal or eligibility text are policy-sensitive. |
| C6-4 | Which language is authoritative if wording differs? | Needed for disputes. |
| C6-5 | Are scripts beyond Latin and Devanagari needed (fonts, line breaking, right-to-left)? | UX4G token and font checks must cover each script. |
| C6-6 | Do notifications and issued certificates follow the portal language or the citizen's stored preference? | Touches CMP-025 and CMP-022. |

## Until the owner answers

- Keep English as the only shipped language. Do not machine-translate government wording.
- Design note B10 describes a switch that reads its language list from CMP-053 metadata, so the
  answers above become configuration, not code.
