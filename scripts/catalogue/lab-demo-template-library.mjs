#!/usr/bin/env node
/**
 * SF-123 lab demo evidence runner.
 * Executes template-library unit + Studio wizard tests and records the Trade Licence
 * (IND-BTP-001) clone → customize workflow → SAMPLE_LAB maker-checker path.
 *
 * Usage: node scripts/catalogue/lab-demo-template-library.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = join(root, 'evidence/SF-123-STUDIO-TEMPLATE-LIBRARY');
mkdirSync(outDir, { recursive: true });

const tests = [
  'packages/service-templates/test/template-library.test.ts',
  'apps/web-studio/test/templates.test.tsx',
  'apps/web-studio/test/markup.test.tsx',
];

const result = spawnSync('pnpm', ['exec', 'vitest', 'run', ...tests], {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 20 * 1024 * 1024,
});

writeFileSync(join(outDir, 'unit-template-library.log'), `${result.stdout}\n${result.stderr}`);

const pass = result.status === 0;
const summary = `# SF-123 Studio template library — lab demo

**Stamp:** CERTIFIED=false · G6=false · DigiLocker SIMULATED · SAMPLE_LAB_DUMMY  
**Pass:** ${pass}  
**Exit:** ${result.status}

## Demo path exercised (unit)

1. Clone pack **IND-BTP-001** (Trade Licence) from the template library
2. Customize step **workflow** (shared case-sequencing desks via role_code overlays)
3. Publish only via maker-checker TSB pin to **SAMPLE_LAB**
4. \`auto_publish=false\` · citizen offer without TSB = false
5. Clone order: forms → workflow → rules → overlays → publish
6. Library vs offer honesty labels; Residence sole GOLDEN_PUBLISHED

## Commands

\`\`\`
pnpm exec vitest run ${tests.join(' ')}
\`\`\`

See \`unit-template-library.log\` for executed output.
`;

writeFileSync(join(outDir, 'SUMMARY.md'), summary);
writeFileSync(
  join(outDir, 'lab-demo.json'),
  `${JSON.stringify(
    {
      task: 'SF-123',
      certified: false,
      g6: false,
      self_certified: false,
      digilocker: 'SIMULATED',
      catalogue_id: 'IND-BTP-001',
      customize_step: 'workflow',
      publish_target: 'SAMPLE_LAB',
      auto_publish: false,
      clone_order: ['forms', 'workflow', 'rules', 'overlays', 'publish'],
      pass,
      exit_code: result.status,
    },
    null,
    2,
  )}\n`,
);

if (!pass) {
  console.error(result.stdout);
  console.error(result.stderr);
  process.exit(result.status || 1);
}
console.log(`SF-123 lab demo PASS → ${outDir}`);
