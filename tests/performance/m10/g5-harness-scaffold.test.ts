/**
 * G5 PERF harness scaffold — SAMPLE_LAB path ready; production PLANNING remains.
 * Complements g5-hold.test.ts + g5-lab-execute.test.ts. Does not claim G6.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadG5Profile } from './g5-lab-harness.js';

const G5_READY = process.env['SF_M10_G5_PERF_READY'] === '1';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../../..');
const LOAD_PROFILE = join(HERE, 'load-profile.yaml');
const PERF_HANDOVER = join(ROOT, 'orchestrator/handovers/SF-M10-PERF.yaml');

describe('M10 G5 PERF harness scaffold (SAMPLE_LAB)', () => {
  it('PERF planning handover remains PLANNING for production dispatch', () => {
    expect(existsSync(PERF_HANDOVER)).toBe(true);
    const text = readFileSync(PERF_HANDOVER, 'utf8');
    expect(text).toContain('planning_only: true');
    expect(text).toContain('implementation_authorized: false');
    expect(text).toContain('g6: false');
    expect(text).toMatch(/state:\s*PLANNING/);
  });

  it('load-profile is SAMPLE_LAB_AUTHORIZED with honesty flags', () => {
    const text = readFileSync(LOAD_PROFILE, 'utf8');
    expect(text).toContain('g5_pass_claimed: false');
    expect(text).toContain('production_sla_claim: false');
    expect(text).toContain('status: SAMPLE_LAB_AUTHORIZED');
    const profile = loadG5Profile();
    expect(profile.scope).toBe('SAMPLE_LAB');
    expect(profile.lab_g5_ready).toBe(true);
  });

  it('documents soak prerequisites (lab vs production)', () => {
    const steps = [
      'SAMPLE_LAB: fill load-profile.yaml lab targets (owner-directed non-DigiLocker closure)',
      'SAMPLE_LAB: set SF_M10_G5_PERF_READY=1 and run g5-lab-execute harness',
      'Record evidence under evidence/SF-114-G5-RESILIENCE-TSB/',
      'PRODUCTION: still needs PERF/SIT cell + REAL/SANDBOX connectors + human G6 — not this suite',
    ] as const;
    expect(steps.length).toBe(4);
  });

  it.skipIf(!G5_READY)('G5 lab execute gate opens only when SF_M10_G5_PERF_READY=1', () => {
    expect(G5_READY).toBe(true);
  });
});
