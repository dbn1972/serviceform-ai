#!/usr/bin/env node
/**
 * Clone SAMPLE_LAB_DUMMY pilot-state overlay to a new LGD state code.
 * Pull fee / eligibility / evidence / SLA from the pilot, remap jurisdiction codes,
 * optionally stamp tenant overlays. No place names. Not statute. CERTIFIED=false · G6=false.
 *
 * Usage:
 *   node scripts/catalogue/clone-pilot-state-overlay.mjs \
 *     --from LGD-S-01 --to LGD-S-02 \
 *     --districts LGD-D-0201,LGD-D-0202 \
 *     --municipalities LGD-U-020101,LGD-U-020102 \
 *     --apply-tenant 0d15ba00-0001-4000-8000-0d15ba0000d1 \
 *     [--overwrite] [--fee-paise 1500] [--sla-days 10]
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const PILOT_DIR = join(ROOT, 'templates/certificate-packs/sample-lab-dummy/pilot-state');
const TENANT_OVERLAY_ROOT = join(ROOT, 'fixtures/lab/platform/tenant-overlays');
const LGD_RE = /^[A-Z0-9][A-Z0-9._-]{1,63}$/;

function arg(name, fallback = undefined) {
  const idx = process.argv.indexOf(name);
  if (idx === -1) return fallback;
  return process.argv[idx + 1] ?? fallback;
}

function flag(name) {
  return process.argv.includes(name);
}

function csv(name) {
  const raw = arg(name);
  if (!raw) return undefined;
  return raw
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

function deepMerge(base, patch) {
  if (!patch) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    if (
      v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      out[k] &&
      typeof out[k] === 'object' &&
      !Array.isArray(out[k])
    ) {
      out[k] = deepMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function rewrite(value, fromCode, toCode) {
  const fromU = fromCode.replace(/-/g, '_');
  const toU = toCode.replace(/-/g, '_');
  if (typeof value === 'string') {
    return value.split(fromCode).join(toCode).split(fromU).join(toU);
  }
  if (Array.isArray(value)) return value.map((v) => rewrite(v, fromCode, toCode));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = rewrite(v, fromCode, toCode);
    return out;
  }
  return value;
}

function main() {
  const manifest = JSON.parse(readFileSync(join(PILOT_DIR, 'manifest.json'), 'utf8'));
  const fromCode = (arg('--from') ?? manifest.pilot_lgd_state_code).trim().toUpperCase();
  const toCode = (arg('--to') ?? '').trim().toUpperCase();
  if (!toCode) {
    console.error('Required: --to <LGD_STATE_CODE>');
    process.exit(2);
  }
  if (!LGD_RE.test(fromCode) || !LGD_RE.test(toCode)) {
    throw new Error('from/to must be LGD-like codes');
  }
  const sourcePath = join(PILOT_DIR, `${fromCode}.json`);
  let source;
  try {
    source = JSON.parse(readFileSync(sourcePath, 'utf8'));
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
    if (code === 'ENOENT') throw new Error(`Source pilot missing: ${fromCode}`);
    throw err;
  }
  const targetPath = join(PILOT_DIR, `${toCode}.json`);
  const overwrite = flag('--overwrite');
  // Avoid existsSync→writeFileSync TOCTOU (CodeQL js/file-system-race).
  const writeFlag = overwrite || fromCode === toCode ? 'w' : 'wx';
  const districts = csv('--districts') ?? source.jurisdiction.allowed_districts;
  const municipalities = csv('--municipalities') ?? source.jurisdiction.allowed_municipalities;
  for (const code of [...districts, ...municipalities]) {
    if (!LGD_RE.test(code)) throw new Error(`Invalid LGD-like code: ${code}`);
  }

  let cloned = rewrite(source, fromCode, toCode);
  cloned = {
    ...cloned,
    policy_kind: 'SAMPLE_LAB_DUMMY',
    lgd_state_code: toCode,
    not_for_production: true,
    not_statutory: true,
    certified: false,
    g6: false,
    self_certified: false,
    honesty_stamp: `SAMPLE_LAB_DUMMY · pilot ${toCode} · cloned from ${fromCode} · not real Act/Rules · DigiLocker SIMULATED`,
    jurisdiction: {
      ...cloned.jurisdiction,
      pilot_state_or_jurisdiction: toCode,
      allowed_states: [toCode],
      allowed_districts: districts,
      allowed_municipalities: municipalities,
    },
  };

  const feePaise = arg('--fee-paise');
  if (feePaise) {
    cloned.fee = deepMerge(cloned.fee, {
      currency: 'INR',
      amount_minor_units: Number(feePaise),
      fee_schedule_ref: `SAMPLE_LAB_DUMMY_FEE_SCHEDULE_${toCode.replace(/-/g, '_')}`,
    });
  }
  const slaDays = arg('--sla-days');
  if (slaDays) {
    cloned.service_time = deepMerge(cloned.service_time, {
      processing_days_working: Number(slaDays),
      clock_start_event: 'APPLICATION_SUBMITTED',
    });
  }

  try {
    writeFileSync(targetPath, `${JSON.stringify(cloned, null, 2)}\n`, { flag: writeFlag });
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
    if (code === 'EEXIST') throw new Error(`Target ${toCode} exists (pass --overwrite)`);
    throw err;
  }

  let tenant_overlays_written = 0;
  const applyTenant = arg('--apply-tenant');
  if (applyTenant) {
    const dir = join(TENANT_OVERLAY_ROOT, applyTenant);
    mkdirSync(dir, { recursive: true });
    let ids = [];
    try {
      ids = readdirSync(dir)
        .filter((n) => /^IND-[A-Z]{3}-[0-9]{3}\.json$/.test(n))
        .map((n) => n.replace(/\.json$/, ''));
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code !== 'ENOENT') throw err;
    }
    for (const catalogueId of ids) {
      if (catalogueId === 'IND-SOC-002') continue;
      const overlay = {
        tenant_id: applyTenant,
        catalogue_id: catalogueId,
        environment_label: 'SAMPLE_LAB',
        jurisdiction_code: toCode,
        jurisdiction: cloned.jurisdiction,
        fee: cloned.fee,
        eligibility: cloned.eligibility,
        evidence: cloned.evidence,
        service_time: cloned.service_time,
        legal_basis: cloned.legal_basis,
      };
      writeFileSync(join(dir, `${catalogueId}.json`), `${JSON.stringify(overlay, null, 2)}\n`);
      tenant_overlays_written += 1;
    }
  }

  console.log(
    JSON.stringify(
      {
        from_lgd_state_code: fromCode,
        to_lgd_state_code: toCode,
        pilot_overlay_path: `templates/certificate-packs/sample-lab-dummy/pilot-state/${toCode}.json`,
        tenant_overlays_written,
        fee: cloned.fee,
        service_time: cloned.service_time,
        jurisdiction: cloned.jurisdiction,
        honesty_stamp: cloned.honesty_stamp,
        certified: false,
        g6: false,
        not_statutory: true,
      },
      null,
      2,
    ),
  );
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
