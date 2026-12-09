# SF-123 Studio template library — lab demo

**Stamp:** CERTIFIED=false · G6=false · DigiLocker SIMULATED · SAMPLE_LAB_DUMMY  
**Pass:** true  
**Exit:** 0

## Demo path exercised (unit)

1. Clone pack **IND-BTP-001** (Trade Licence) from the template library
2. Customize step **workflow** (shared case-sequencing desks via role_code overlays)
3. Publish only via maker-checker TSB pin to **SAMPLE_LAB**
4. `auto_publish=false` · citizen offer without TSB = false
5. Clone order: forms → workflow → rules → overlays → publish
6. Library vs offer honesty labels; Residence sole GOLDEN_PUBLISHED

## Commands

```
pnpm exec vitest run packages/service-templates/test/template-library.test.ts apps/web-studio/test/templates.test.tsx apps/web-studio/test/markup.test.tsx
```

See `unit-template-library.log` for executed output.
