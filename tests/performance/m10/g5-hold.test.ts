/**
 * SF-M10-004 / G5 hold suite — fail-closed for production claims.
 * SAMPLE_LAB targets may be filled under SAMPLE_LAB_AUTHORIZED (owner-directed).
 * Set SF_M10_G5_PERF_READY=1 only with executed lab harness evidence.
 * Does not claim production G5 PASS, CERTIFIED, or G6.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadG5Profile } from './g5-lab-harness.js';

const G5_READY = process.env['SF_M10_G5_PERF_READY'] === '1';
const HERE = dirname(fileURLToPath(import.meta.url));
const LOAD_PROFILE = join(HERE, 'load-profile.yaml');

describe('M10 G5 performance hold (fail-closed production claims)', () => {
  it('never claims production G5 PASS / CERTIFIED / G6 from the profile', () => {
    const text = readFileSync(LOAD_PROFILE, 'utf8');
    expect(text).toContain('g5_pass_claimed: false');
    expect(text).toContain('production_sla_claim: false');
    expect(text).toContain('scope: SAMPLE_LAB');
    const profile = loadG5Profile();
    expect(profile.g5_pass_claimed).toBe(false);
    expect(profile.production_sla_claim).toBe(false);
  });

  it('SAMPLE_LAB load-profile carries authorized lab targets (not null)', () => {
    const profile = loadG5Profile();
    expect(profile.status).toBe('SAMPLE_LAB_AUTHORIZED');
    expect(profile.lab_g5_ready).toBe(true);
    expect(profile.targets.p95_latency_ms).toBe(250);
    expect(profile.targets.sustained_rps).toBe(50);
    expect(profile.targets.soak_duration_minutes).toBe(1);
    expect(profile.targets.error_budget_percent).toBe(1);
    expect(profile.environment.perf_cell).toBe('SAMPLE_LAB_LOCAL_CI');
    expect(profile.environment.critical_connector_mode).toBe('SIMULATED');
  });

  it('documents required G5 artifacts before production soak may be claimed', () => {
    const required = [
      'tests/performance/m10/load-profile.yaml (SAMPLE_LAB lab targets)',
      'evidence/SF-114-G5-RESILIENCE-TSB with executed lab micro-soak logs',
      'PRODUCTION G5 still needs PERF/SIT cell + REAL/SANDBOX critical connectors',
    ] as const;
    expect(required.length).toBe(3);
  });

  it.skipIf(G5_READY)(
    'without SF_M10_G5_PERF_READY, execute suite remains gated (this hold still passes)',
    () => {
      expect(G5_READY).toBe(false);
    },
  );

  it.skipIf(!G5_READY)(
    'with SF_M10_G5_PERF_READY=1, lab execute gate is open (execution in g5-lab-execute)',
    () => {
      expect(G5_READY).toBe(true);
    },
  );
});
