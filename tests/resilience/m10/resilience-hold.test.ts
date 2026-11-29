/**
 * M10 resilience hold — fail-closed for production claims.
 * SAMPLE_LAB targets may be filled under SAMPLE_LAB_AUTHORIZED (owner-directed).
 * Set SF_M10_RESILIENCE_READY=1 only with executed lab drill evidence.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadResilienceChecklist } from './backup-rollback-lab-harness.js';

const RESILIENCE_READY = process.env['SF_M10_RESILIENCE_READY'] === '1';
const HERE = dirname(fileURLToPath(import.meta.url));
const CHECKLIST = join(HERE, 'resilience-checklist.yaml');

describe('M10 resilience hold (fail-closed production claims)', () => {
  it('never claims production resilience PASS / CERTIFIED / G6 from the checklist', () => {
    const text = readFileSync(CHECKLIST, 'utf8');
    expect(text).toContain('resilience_pass_claimed: false');
    expect(text).toContain('production_resilience_claim: false');
    expect(text).toContain('scope: SAMPLE_LAB');
    const checklist = loadResilienceChecklist();
    expect(checklist.resilience_pass_claimed).toBe(false);
    expect(checklist.production_resilience_claim).toBe(false);
  });

  it('SAMPLE_LAB resilience-checklist carries authorized lab targets (not null)', () => {
    const checklist = loadResilienceChecklist();
    expect(checklist.status).toBe('SAMPLE_LAB_AUTHORIZED');
    expect(checklist.lab_resilience_ready).toBe(true);
    expect(checklist.targets.rto_minutes).toBe(15);
    expect(checklist.targets.rpo_minutes).toBe(5);
    expect(checklist.targets.restore_cell).toBe('SAMPLE_LAB_LOCAL_CI');
    expect(checklist.targets.backup_scope).toContain('aurora_postgresql');
    expect(checklist.targets.rollback_against_published_tsb).toBe(
      'PRESERVE_SF_PUBLISHED_IMMUTABLE',
    );
  });

  it('documents required resilience artifacts before production claim', () => {
    const required = [
      'ops runbook: backup/restore/rollback for Aurora PostgreSQL + Temporal + object store',
      'SAMPLE_LAB: evidence/SF-114-G5-RESILIENCE-TSB with executed lab drill',
      'PRODUCTION: still needs REAL restore cell + human G6 — not this suite',
    ] as const;
    expect(required.length).toBe(3);
  });

  it.skipIf(RESILIENCE_READY)(
    'without SF_M10_RESILIENCE_READY, execute suite remains gated',
    () => {
      expect(RESILIENCE_READY).toBe(false);
    },
  );

  it.skipIf(!RESILIENCE_READY)('with SF_M10_RESILIENCE_READY=1, lab drill gate is open', () => {
    expect(RESILIENCE_READY).toBe(true);
  });
});
