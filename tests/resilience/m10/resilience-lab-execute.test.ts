/**
 * SAMPLE_LAB resilience execute suite — runs drill when SF_M10_RESILIENCE_READY=1.
 * Does NOT claim production resilience PASS, CERTIFIED, or G6.
 */
import { describe, expect, it } from 'vitest';
import {
  loadBackupChecklist,
  loadResilienceChecklist,
  runSampleLabBackupRollbackDrill,
} from './backup-rollback-lab-harness.js';

const RESILIENCE_READY = process.env['SF_M10_RESILIENCE_READY'] === '1';

describe('M10 SAMPLE_LAB resilience execute (lab only)', () => {
  it('checklists are SAMPLE_LAB_AUTHORIZED with filled lab targets', () => {
    const resilience = loadResilienceChecklist();
    const backup = loadBackupChecklist();
    expect(resilience.status).toBe('SAMPLE_LAB_AUTHORIZED');
    expect(resilience.scope).toBe('SAMPLE_LAB');
    expect(resilience.production_resilience_claim).toBe(false);
    expect(resilience.resilience_pass_claimed).toBe(false);
    expect(resilience.lab_resilience_ready).toBe(true);
    expect(resilience.targets.rto_minutes).toBe(15);
    expect(resilience.targets.rpo_minutes).toBe(5);
    expect(resilience.targets.restore_cell).toBe('SAMPLE_LAB_LOCAL_CI');
    expect(backup.backup_rollback_pass_claimed).toBe(false);
    expect(backup.drill.rollback_of_unpublished_change).toBe(true);
    expect(backup.drill.published_tsb_pin_preserved).toBe(true);
  });

  it.skipIf(!RESILIENCE_READY)(
    'executed SAMPLE_LAB backup/restore/rollback drill preserves published TSB pin',
    () => {
      const result = runSampleLabBackupRollbackDrill({
        now: '2026-11-29T17:40:00.000Z',
      });
      expect(result.CERTIFIED).toBe(false);
      expect(result.g6).toBe(false);
      expect(result.resilience_pass_claimed).toBe(false);
      expect(result.production_resilience_claim).toBe(false);
      expect(result.pass, `lab drill failed: ${result.reason_codes.join(',')}`).toBe(true);
      expect(result.rollback_of_unpublished_change).toBe(true);
      expect(result.published_tsb_pin_preserved).toBe(true);
      expect(result.restore_duration_ms).toBeLessThan(result.rto_minutes_target * 60_000);
      expect(result.scopes.aurora_postgresql).toBe('SAMPLE_LAB_FIXTURE_SNAPSHOT');
    },
  );
});
