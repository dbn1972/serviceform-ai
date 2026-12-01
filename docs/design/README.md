# Design notes (UAT Part B)

Short design notes written before any build, per the UAT fix brief. Each note keeps CMP boundaries,
names the contracts or ADRs it needs, and lists thin slices. Status is **PROPOSED**: nothing here is
accepted architecture. Anything that needs an ADR or Contract Change Request says so.

Component ids used here are the ones in `specs/component-map.yaml` (for example CMP-034 Master Data,
CMP-053 Localization, CMP-058 Semantic Registry). The UAT brief mislabelled two of them
(CMP-010 and CMP-011); the real ones are used below.

| Note | Item | Needs ADR / CCR |
|------|------|-----------------|
| [b01-new-service-wizard.md](b01-new-service-wizard.md) | B1 One-path new service wizard | CCR (placement from DB, ADR-0007 follow-up) |
| [b02-publication-inbox.md](b02-publication-inbox.md) | B2 Publication inbox with diff | CCR (list endpoint) |
| [b03-test-sandbox.md](b03-test-sandbox.md) | B3 End-to-end test sandbox | ADR (sandbox isolation) |
| [b04-backend-submit-checks.md](b04-backend-submit-checks.md) | B4 Submit checks in the backend | CCR |
| [b05-b08-designer-depth.md](b05-b08-designer-depth.md) | B5 forms, B6 rules, B7 workflow, B8 fee/SLA/evidence/credential | per slice |
| [b09-case-lifecycle-profiles.md](b09-case-lifecycle-profiles.md) | B9 Lifecycle per service | ADR |
| [b10-citizen-certificate-language.md](b10-citizen-certificate-language.md) | B10 Certificate and language | CCR (after C6) |
| [b11-privacy-rights-desk.md](b11-privacy-rights-desk.md) | B11 Privacy rights desk | CCR |
| [b12-branding.md](b12-branding.md) | B12 Branding | none for tenant slice (done) |
| [b-studio-drafts.md](b-studio-drafts.md) | A18 Server-side draft list | CCR (CMP-033 list) |
