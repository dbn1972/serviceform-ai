# B10 — Citizen certificate view and language

Status: PROPOSED. Languages blocked on decision C6. Related: CMP-022, CMP-023, CMP-024, CMP-053, CMP-054.

## Certificate

- After issue, the citizen sees the signed certificate inline and can download it. Source: the
  CMP-022 credential and CMP-032 storage object, read under the citizen-owner grant (OPA), through
  the citizen BFF. Today the status page shows credential status only.
- QR code and a **public verification page** (CMP-023): anyone with the QR link sees only the
  minimum verification result (valid, revoked, issuer, issue date). No personal data beyond what the
  credential policy allows. Revocation is read from CMP-024.
- Slices: (1) inline view and download for the owner; (2) QR on the document; (3) public
  verification page with a tenant-negative test and rate limiting.
- DigiLocker publication is separate and out of scope.

## Language

- A language switch on every citizen screen, reading its list from CMP-053 (tenant overlay), not a
  constant. The list itself is decision C6. Until then the portal stays English.
- Shipping needs: string extraction for portal chrome, locale-aware dates and numbers, form labels
  from the pinned form version's localised bundle (B5), notification templates (CMP-025), font
  coverage per script (UX4G token check), and an accessibility pass per language.
- Do not machine-translate government text; translations go through maker-checker.
