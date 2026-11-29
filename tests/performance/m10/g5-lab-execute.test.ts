/**
 * SAMPLE_LAB G5 execute suite — runs only when SF_M10_G5_PERF_READY=1.
 * Asserts measured lab micro-soak vs load-profile targets.
 * Does NOT claim production G5 PASS, CERTIFIED, or G6.
 */
import { describe, expect, it } from 'vitest';
import { loadG5Profile, runSampleLabG5Harness } from './g5-lab-harness.js';

const G5_READY = process.env['SF_M10_G5_PERF_READY'] === '1';

describe('M10 SAMPLE_LAB G5 execute (lab only)', () => {
  it('load-profile is SAMPLE_LAB_AUTHORIZED with filled lab targets', () => {
    const profile = loadG5Profile();
    expect(profile.status).toBe('SAMPLE_LAB_AUTHORIZED');
    expect(profile.scope).toBe('SAMPLE_LAB');
    expect(profile.production_sla_claim).toBe(false);
    expect(profile.g5_pass_claimed).toBe(false);
    expect(profile.lab_g5_ready).toBe(true);
    expect(profile.targets.p95_latency_ms).toBeGreaterThan(0);
    expect(profile.targets.sustained_rps).toBeGreaterThan(0);
    expect(profile.targets.soak_duration_minutes).toBeGreaterThan(0);
    expect(profile.environment.perf_cell).toBe('SAMPLE_LAB_LOCAL_CI');
    expect(profile.environment.critical_connector_mode).toBe('SIMULATED');
  });

  it.skipIf(!G5_READY)(
    'executed SAMPLE_LAB micro-soak meets lab targets (not production SLA)',
    () => {
      // CI evidence: 5s micro-soak is enough to sample RPS/p95 vs lab ceilings.
      // Full profile soak_duration_minutes remains documented for longer lab cells.
      const result = runSampleLabG5Harness({ soak_seconds: 5 });
      expect(result.CERTIFIED).toBe(false);
      expect(result.g6).toBe(false);
      expect(result.g5_pass_claimed).toBe(false);
      expect(result.production_sla_claim).toBe(false);
      expect(result.scope).toBe('SAMPLE_LAB');
      expect(result.samples).toBeGreaterThan(10);
      expect(result.pass, `lab G5 failed: ${result.reason_codes.join(',')}`).toBe(true);
      expect(result.measured_p95_ms).toBeLessThanOrEqual(result.targets.p95_latency_ms);
      expect(result.measured_rps).toBeGreaterThanOrEqual(result.targets.sustained_rps);
      expect(result.error_rate_percent).toBeLessThanOrEqual(result.targets.error_budget_percent);
    },
  );
});
