// SAMPLE_LAB platform host bootstrap (SF-M10-B-2). Local/CI only.
// Applies migrations with the admin DATABASE_URL, (re)creates one runtime LOGIN role per composed
// component (ADR-0006: sf_app + that component's _rw role only; NOSUPERUSER, NOBYPASSRLS) and writes
// a gitignored env file. Generated secrets are never printed.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const adminUrl = process.env.DATABASE_URL;
const environment = process.env.SF_ENVIRONMENT ?? 'LOCAL';
const outFile = resolve(process.env.SF_PLATFORM_LAB_ENV_FILE ?? join(ROOT, '.platform-lab/env'));
const opaUrl = process.env.SF_OPA_URL ?? 'http://127.0.0.1:8181';
const temporalAddress =
  process.env.SF_TEMPORAL_ADDRESS ?? `127.0.0.1:${process.env.SF_TEMPORAL_PORT ?? '7233'}`;

if (!adminUrl) {
  console.error('platform-lab-bootstrap: DATABASE_URL (admin) is required');
  process.exit(1);
}
if (!['LOCAL', 'CI'].includes(environment)) {
  console.error(`platform-lab-bootstrap: refused in ${environment} (SAMPLE_LAB is LOCAL/CI only)`);
  process.exit(1);
}

const ROLES = [
  { login: 'sf_lab_cmp004', member: 'sf_cmp004_rw', env: 'DATABASE_URL_CMP004' },
  { login: 'sf_lab_cmp009', member: 'sf_cmp009_rw', env: 'DATABASE_URL_CMP009' },
  { login: 'sf_lab_cmp015', member: 'sf_cmp015_rw', env: 'DATABASE_URL_CMP015' },
  // SF-47: CMP-019 deficiency notices (Raise Deficiency → citizen resubmit)
  { login: 'sf_lab_cmp019', member: 'sf_cmp019_rw', env: 'DATABASE_URL_CMP019' },
  // SF-49: CMP-013 document upload (apply + deficiency evidence technical accept)
  { login: 'sf_lab_cmp013', member: 'sf_cmp013_rw', env: 'DATABASE_URL_CMP013' },
  { login: 'sf_lab_cmp016', member: 'sf_cmp016_rw', env: 'DATABASE_URL_CMP016' },
  // SF-46: CMP-017 work queue / HUMAN_TASK from Studio graph
  { login: 'sf_lab_cmp017', member: 'sf_cmp017_rw', env: 'DATABASE_URL_CMP017' },
  { login: 'sf_lab_cmp022', member: 'sf_cmp022_rw', env: 'DATABASE_URL_CMP022' },
  { login: 'sf_lab_cmp024', member: 'sf_cmp024_rw', env: 'DATABASE_URL_CMP024' },
  { login: 'sf_lab_cmp012', member: 'sf_cmp012_rw', env: 'DATABASE_URL_CMP012' },
  { login: 'sf_lab_cmp005', member: 'sf_cmp005_rw', env: 'DATABASE_URL_CMP005' },
  { login: 'sf_lab_cmp030', member: 'sf_cmp030_rw', env: 'DATABASE_URL_CMP030' },
  // SF-M10-B-4: CMP-033 metadata, CMP-051 maker-checker, CMP-052 versioning
  { login: 'sf_lab_cmp033', member: 'sf_cmp033_rw', env: 'DATABASE_URL_CMP033' },
  { login: 'sf_lab_cmp051', member: 'sf_cmp051_rw', env: 'DATABASE_URL_CMP051' },
  { login: 'sf_lab_cmp052', member: 'sf_cmp052_rw', env: 'DATABASE_URL_CMP052' },
  // SAMPLE_LAB grievance / helpdesk (CMP-027)
  { login: 'sf_lab_cmp027', member: 'sf_cmp027_rw', env: 'DATABASE_URL_CMP027' },
  // SF-57: CMP-018 inspection / verification desk
  { login: 'sf_lab_cmp018', member: 'sf_cmp018_rw', env: 'DATABASE_URL_CMP018' },

  // SF-53: CMP-029 SLA clocks (officer case visibility + deficiency pause)
  { login: 'sf_lab_cmp029', member: 'sf_cmp029_rw', env: 'DATABASE_URL_CMP029' },
  // SF-54: CMP-057 assisted / CSC apply shell (Constitution #36)
  { login: 'sf_lab_cmp057', member: 'sf_cmp057_rw', env: 'DATABASE_URL_CMP057' },
  // SF-62: CMP-056 appointment / scheduling shell (Constitution #37)
  { login: 'sf_lab_cmp056', member: 'sf_cmp056_rw', env: 'DATABASE_URL_CMP056' },
  // Privacy centre UI: CMP-061 rights orchestration (consent via CMP-030; retention posture catalogue)
  { login: 'sf_lab_cmp061', member: 'sf_cmp061_rw', env: 'DATABASE_URL_CMP061' },
  // SF-63: M08 search / analytics / ops / discovery thin golden UI
  { login: 'sf_lab_cmp035', member: 'sf_cmp035_rw', env: 'DATABASE_URL_CMP035' },
  { login: 'sf_lab_cmp045', member: 'sf_cmp045_rw', env: 'DATABASE_URL_CMP045' },
  { login: 'sf_lab_cmp046', member: 'sf_cmp046_rw', env: 'DATABASE_URL_CMP046' },
  { login: 'sf_lab_cmp006', member: 'sf_cmp006_rw', env: 'DATABASE_URL_CMP006' },
  // SF-55: CMP-025/026 journey notifications (SIM SMS + messaging)
  { login: 'sf_lab_cmp025', member: 'sf_cmp025_rw', env: 'DATABASE_URL_CMP025' },
  { login: 'sf_lab_cmp026', member: 'sf_cmp026_rw', env: 'DATABASE_URL_CMP026' },
  // SF-56: CMP-020/021 SAMPLE_LAB DUMMY fee>0 + SIMULATED payment (REAL owner-held)
  { login: 'sf_lab_cmp020', member: 'sf_cmp020_rw', env: 'DATABASE_URL_CMP020' },
  { login: 'sf_lab_cmp021', member: 'sf_cmp021_rw', env: 'DATABASE_URL_CMP021' },
  // A5: in-process stand-in for the CMP-038 relay. sf_outbox_publisher ONLY (never sf_app/_rw);
  // reads/marks outbox rows, owns no domain table.
  {
    login: 'sf_lab_outbox_drain',
    grants: ['sf_outbox_publisher'],
    env: 'DATABASE_URL_OUTBOX_DRAIN',
  },
];

function previous() {
  if (!existsSync(outFile)) return {};
  return Object.fromEntries(
    readFileSync(outFile, 'utf8')
      .split('\n')
      .filter((l) => l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
  );
}

execFileSync(
  'pnpm',
  [
    'exec',
    'node-pg-migrate',
    'up',
    '--migrations-dir',
    'migrations',
    '--migrations-table',
    'sf_schema_migrations',
    '--migrations-schema',
    'sf_platform',
    '--create-migrations-schema',
    '--check-order',
  ],
  { cwd: join(ROOT, 'db'), stdio: ['ignore', 'ignore', 'inherit'], env: process.env },
);

const prior = previous();
const admin = new pg.Client({ connectionString: adminUrl });
await admin.connect();
const out = {
  SF_ENVIRONMENT: environment,
  SF_PLATFORM_LAB_DIR: join(ROOT, 'fixtures/lab/platform'),
  SF_OPA_URL: opaUrl,
  SF_OPA_TOKEN: 'pep',
  // CMP-016 sequencing (B-2c): Temporal dev server started by scripts/dev/platform-lab.sh.
  SF_TEMPORAL_ADDRESS: temporalAddress,
  SF_TEMPORAL_NAMESPACE: 'default',
  SF_TEMPORAL_TASK_QUEUE: process.env.SF_TEMPORAL_TASK_QUEUE ?? 'sf-sample-lab-workflow',
  // Lab-sized limits: with SF_TRUSTED_PROXY_HOPS unset, all portal traffic shares the BFF address
  // (SEC F-08). To key by client address, set SF_TRUSTED_PROXY_HOPS=127.0.0.1,::1 and ensure the
  // BFF forwards X-Forwarded-For (ADR-0008). Default remains untrusted so forged XFF cannot rotate
  // buckets on direct host calls.
  SF_IDENTITY_RATE_LIMIT_MAX: '3000',
  SF_FORMS_RATE_LIMIT_MAX: '3000',
  SF_PROFILE_RATE_LIMIT_MAX: '3000',
  SF_STUDIO_RATE_LIMIT_MAX: '3000',
  SF_GATEWAY_RATE_LIMIT_MAX: '20000',
  ...(process.env.SF_TRUSTED_PROXY_HOPS
    ? { SF_TRUSTED_PROXY_HOPS: process.env.SF_TRUSTED_PROXY_HOPS }
    : {}),
  // C1: optional four-eyes mode (ENFORCE|OVERRIDE|ALLOW). Absent → SAMPLE_LAB defaults to ALLOW overlay.
  ...(process.env.SF_CMP015_FOUR_EYES_MODE
    ? { SF_CMP015_FOUR_EYES_MODE: process.env.SF_CMP015_FOUR_EYES_MODE }
    : {}),
  ...(process.env.SF_SAMPLE_LAB_FOUR_EYES_OVERLAY
    ? { SF_SAMPLE_LAB_FOUR_EYES_OVERLAY: process.env.SF_SAMPLE_LAB_FOUR_EYES_OVERLAY }
    : {}),
  // A stable pepper keeps the same synthetic mobile mapped to the same citizen across restarts.
  SF_CMP004_PEPPER: prior.SF_CMP004_PEPPER ?? randomBytes(32).toString('hex'),
};
try {
  const base = new URL(adminUrl);
  for (const role of ROLES) {
    const password = randomBytes(18).toString('hex');
    // One guarded DO block (no CREATE ROLE IF NOT EXISTS in PostgreSQL): create or re-key the login.
    const built = await admin.query(
      `SELECT format(
         $f$DO $do$ BEGIN
           IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = %1$L) THEN
             ALTER ROLE %1$I LOGIN PASSWORD %2$L NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE INHERIT;
           ELSE
             CREATE ROLE %1$I LOGIN PASSWORD %2$L NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE INHERIT;
           END IF;
         END $do$$f$, $1::text, $2::text) AS s`,
      [role.login, password],
    );
    await admin.query(String(built.rows[0].s));
    for (const granted of role.grants ?? ['sf_app', role.member]) {
      const grant = await admin.query('SELECT format($1::text, $2::text, $3::text) AS s', [
        'GRANT %I TO %I',
        granted,
        role.login,
      ]);
      await admin.query(String(grant.rows[0].s));
    }
    const url = new URL(base.href);
    url.username = role.login;
    url.password = password;
    out[role.env] = url.href;
  }
} finally {
  await admin.end();
}

mkdirSync(dirname(outFile), { recursive: true });
/** Quote values so paths with spaces survive `source` in platform-lab.sh (A19e). */
function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}
writeFileSync(
  outFile,
  `${Object.entries(out)
    .map(([k, v]) => `${k}=${shellQuote(v)}`)
    .join('\n')}\n`,
  { mode: 0o600 },
);
console.log(
  `platform-lab-bootstrap: migrations applied; ${ROLES.length} runtime logins; env written`,
);
