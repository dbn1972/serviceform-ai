/**
 * M10 backup / restore / rollback harness scaffold — SAMPLE_LAB authorized.
 * Complements resilience-hold + resilience-lab-execute. Does not claim G6.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadBackupChecklist } from './backup-rollback-lab-harness.js';

const RESILIENCE_READY = process.env['SF_M10_RESILIENCE_READY'] === '1';
const HERE = dirname(fileURLToPath(import.meta.url));
const CHECKLIST = join(HERE, 'backup-rollback-checklist.yaml');

describe('M10 backup/rollback harness scaffold (SAMPLE_LAB)', () => {
  it('never claims backup/rollback production PASS', () => {
    const text = readFileSync(CHECKLIST, 'utf8');
    expect(text).toContain('backup_rollback_pass_claimed: false');
    expect(text).toContain('production_resilience_claim: false');
    expect(text).toContain('status: SAMPLE_LAB_AUTHORIZED');
  });

  it('backup-rollback-checklist carries SAMPLE_LAB drill expectations', () => {
    const checklist = loadBackupChecklist();
    expect(checklist.status).toBe('SAMPLE_LAB_AUTHORIZED');
    expect(checklist.drill.rollback_of_unpublished_change).toBe(true);
    expect(checklist.drill.published_tsb_pin_preserved).toBe(true);
    expect(checklist.scopes.aurora_postgresql).toBe('SAMPLE_LAB_FIXTURE_SNAPSHOT');
    expect(checklist.scopes.temporal_namespace).toBe('SAMPLE_LAB_TEMPORAL_FIXTURE');
    expect(checklist.scopes.object_store).toBe('SAMPLE_LAB_OBJECT_STORE_FIXTURE');
  });

  it('documents required drill artifacts before production G6 resilience', () => {
    const required = [
      'ops runbook covering Aurora PostgreSQL + Temporal + object store',
      'SAMPLE_LAB executed restore drill log under evidence/SF-114-G5-RESILIENCE-TSB/',
      'rollback drill that preserves published TSB immutability',
      'PRODUCTION REAL-cell evidence still required for G6 — DigiLocker out of this stream',
    ] as const;
    expect(required.length).toBe(4);
  });

  it.skipIf(!RESILIENCE_READY)(
    'Backup/restore/rollback drill gate opens when SF_M10_RESILIENCE_READY=1',
    () => {
      expect(RESILIENCE_READY).toBe(true);
    },
  );
});
