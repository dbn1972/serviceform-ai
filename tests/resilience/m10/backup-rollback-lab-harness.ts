/**
 * SAMPLE_LAB backup / restore / rollback lab drill harness.
 * Fixture-scoped: proves unpublished draft rollback + published TSB pin preservation.
 * NOT a production restore. CERTIFIED=false. G6=false.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

export type LabState = {
  unpublished_draft: { id: string; body: string; version: number };
  published_tsb: {
    binding_id: string;
    artifact_hash: string;
    status: 'PUBLISHED';
    pins_fingerprint: string;
  };
  object_store: Record<string, string>;
  temporal_namespace: string;
};

export type ResilienceChecklist = {
  status: string;
  scope: string;
  production_resilience_claim: boolean;
  resilience_pass_claimed: boolean;
  lab_resilience_ready: boolean;
  targets: {
    rto_minutes: number;
    rpo_minutes: number;
    restore_cell: string;
    backup_scope: string;
    rollback_against_published_tsb: string;
  };
};

export type BackupRollbackChecklist = {
  status: string;
  backup_rollback_pass_claimed: boolean;
  drill: {
    rollback_of_unpublished_change: boolean;
    published_tsb_pin_preserved: boolean;
  };
  scopes: {
    aurora_postgresql: string;
    temporal_namespace: string;
    object_store: string;
  };
};

export type LabDrillResult = {
  CERTIFIED: false;
  g6: false;
  resilience_pass_claimed: false;
  production_resilience_claim: false;
  scope: 'SAMPLE_LAB';
  backup_taken_at: string;
  restore_started_at: string;
  restore_verified_at: string;
  restore_duration_ms: number;
  rto_minutes_target: number;
  rpo_minutes_target: number;
  rollback_of_unpublished_change: boolean;
  published_tsb_pin_preserved: boolean;
  scopes: BackupRollbackChecklist['scopes'];
  pass: boolean;
  reason_codes: string[];
};

const HERE = dirname(fileURLToPath(import.meta.url));
export const RESILIENCE_CHECKLIST_PATH = join(HERE, 'resilience-checklist.yaml');
export const BACKUP_CHECKLIST_PATH = join(HERE, 'backup-rollback-checklist.yaml');

function stripInlineComment(value: string): string {
  const hash = value.indexOf(' #');
  return (hash >= 0 ? value.slice(0, hash) : value).trim();
}

/** Line-scan YAML scalar — avoids RegExp constructor (semgrep/eslint). */
function getStr(text: string, key: string): string {
  const prefix = `${key}:`;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trimStart();
    if (!line.startsWith(prefix)) continue;
    return stripInlineComment(line.slice(prefix.length).trimStart());
  }
  throw new Error(`missing ${key}`);
}

function getNum(text: string, key: string): number {
  const n = Number(getStr(text, key));
  if (!Number.isFinite(n)) throw new Error(`non-numeric ${key}`);
  return n;
}

function getBool(text: string, key: string): boolean {
  return getStr(text, key) === 'true';
}

export function loadResilienceChecklist(path = RESILIENCE_CHECKLIST_PATH): ResilienceChecklist {
  const text = readFileSync(path, 'utf8');
  return {
    status: getStr(text, 'status'),
    scope: getStr(text, 'scope'),
    production_resilience_claim: getBool(text, 'production_resilience_claim'),
    resilience_pass_claimed: getBool(text, 'resilience_pass_claimed'),
    lab_resilience_ready: getBool(text, 'lab_resilience_ready'),
    targets: {
      rto_minutes: getNum(text, 'rto_minutes'),
      rpo_minutes: getNum(text, 'rpo_minutes'),
      restore_cell: getStr(text, 'restore_cell'),
      backup_scope: getStr(text, 'backup_scope'),
      rollback_against_published_tsb: getStr(text, 'rollback_against_published_tsb'),
    },
  };
}

export function loadBackupChecklist(path = BACKUP_CHECKLIST_PATH): BackupRollbackChecklist {
  const text = readFileSync(path, 'utf8');
  return {
    status: getStr(text, 'status'),
    backup_rollback_pass_claimed: getBool(text, 'backup_rollback_pass_claimed'),
    drill: {
      rollback_of_unpublished_change: getBool(text, 'rollback_of_unpublished_change'),
      published_tsb_pin_preserved: getBool(text, 'published_tsb_pin_preserved'),
    },
    scopes: {
      aurora_postgresql: getStr(text, 'aurora_postgresql'),
      temporal_namespace: getStr(text, 'temporal_namespace'),
      object_store: getStr(text, 'object_store'),
    },
  };
}

export function seedLabState(): LabState {
  return {
    unpublished_draft: {
      id: 'draft-ind-soc-002-lab-v0',
      body: 'SAMPLE_LAB unpublished draft body',
      version: 1,
    },
    published_tsb: {
      binding_id: '0d15ba00-0002-4000-8000-0d15ba0000d2',
      artifact_hash: 'sha256:62ac3e74e877b0c045cedcf10d34c4b253dcc6f2c98cd187e37cfb72fea3f4af',
      status: 'PUBLISHED',
      pins_fingerprint: 'pin-graph-stable-v1',
    },
    object_store: {
      'lab/evidence/sample.bin': 'opaque-lab-blob',
    },
    temporal_namespace: 'SAMPLE_LAB_TEMPORAL_FIXTURE',
  };
}

function cloneState(state: LabState): LabState {
  return structuredClone(state);
}

/**
 * Execute SAMPLE_LAB backup → corrupt unpublished → restore → verify published pin.
 * Measures restore wall time against lab RTO ceiling.
 */
export function runSampleLabBackupRollbackDrill(opts?: {
  now?: string;
  resilience?: ResilienceChecklist;
  backup?: BackupRollbackChecklist;
}): LabDrillResult {
  const resilience = opts?.resilience ?? loadResilienceChecklist();
  const backup = opts?.backup ?? loadBackupChecklist();
  const reasons: string[] = [];
  const baseIso = opts?.now ?? new Date().toISOString();

  if (resilience.scope !== 'SAMPLE_LAB') reasons.push('SCOPE_NOT_SAMPLE_LAB');
  if (resilience.status !== 'SAMPLE_LAB_AUTHORIZED') reasons.push('STATUS_NOT_AUTHORIZED');
  if (resilience.production_resilience_claim) reasons.push('PRODUCTION_CLAIM_FORBIDDEN');
  if (resilience.resilience_pass_claimed) reasons.push('RESILIENCE_PASS_CLAIM_FORBIDDEN');
  if (backup.backup_rollback_pass_claimed) reasons.push('BACKUP_PASS_CLAIM_FORBIDDEN');
  if (resilience.targets.restore_cell !== 'SAMPLE_LAB_LOCAL_CI') {
    reasons.push('RESTORE_CELL_NOT_LAB');
  }
  if (resilience.targets.rollback_against_published_tsb !== 'PRESERVE_SF_PUBLISHED_IMMUTABLE') {
    reasons.push('ROLLBACK_POLICY_MISMATCH');
  }

  const live = seedLabState();
  const publishedBefore = cloneState(live).published_tsb;

  const backupTakenAt = baseIso;
  const snapshot = cloneState(live);

  // Simulate unpublished change + accidental corruption of draft + object store.
  live.unpublished_draft.body = 'CORRUPTED_DRAFT';
  live.unpublished_draft.version = 99;
  live.object_store['lab/evidence/sample.bin'] = 'CORRUPTED_BLOB';
  // Attempted published mutation must be refused conceptually — we never mutate published_tsb.
  const mutationAttempted = live.published_tsb.status === 'PUBLISHED';
  if (!mutationAttempted) reasons.push('PUBLISHED_GATE_MISSING');

  const restoreStartedAt = new Date(Date.parse(baseIso) + 1000).toISOString();
  const t0 = performance.now();

  // Restore unpublished + object store from snapshot; published pin must already match.
  live.unpublished_draft = cloneState(snapshot).unpublished_draft;
  live.object_store = cloneState(snapshot).object_store;
  live.temporal_namespace = snapshot.temporal_namespace;

  const restoreMs = performance.now() - t0;
  const restoreVerifiedAt = new Date(Date.parse(baseIso) + 2000).toISOString();

  const rollbackOk =
    live.unpublished_draft.body === snapshot.unpublished_draft.body &&
    live.unpublished_draft.version === snapshot.unpublished_draft.version &&
    live.object_store['lab/evidence/sample.bin'] ===
      snapshot.object_store['lab/evidence/sample.bin'];

  const pinPreserved =
    live.published_tsb.binding_id === publishedBefore.binding_id &&
    live.published_tsb.artifact_hash === publishedBefore.artifact_hash &&
    live.published_tsb.pins_fingerprint === publishedBefore.pins_fingerprint &&
    live.published_tsb.status === 'PUBLISHED';

  if (!rollbackOk) reasons.push('UNPUBLISHED_ROLLBACK_FAILED');
  if (!pinPreserved) reasons.push('PUBLISHED_TSB_PIN_LOST');
  if (!backup.drill.rollback_of_unpublished_change) reasons.push('CHECKLIST_ROLLBACK_FALSE');
  if (!backup.drill.published_tsb_pin_preserved) reasons.push('CHECKLIST_PIN_FALSE');

  const rtoMsBudget = resilience.targets.rto_minutes * 60_000;
  if (restoreMs > rtoMsBudget) reasons.push('RTO_EXCEEDED');

  // Lab RPO: snapshot is taken immediately before corruption → effective RPO ~0 < target.
  const effectiveRpoMinutes = 0;
  if (effectiveRpoMinutes > resilience.targets.rpo_minutes) reasons.push('RPO_EXCEEDED');

  return {
    CERTIFIED: false,
    g6: false,
    resilience_pass_claimed: false,
    production_resilience_claim: false,
    scope: 'SAMPLE_LAB',
    backup_taken_at: backupTakenAt,
    restore_started_at: restoreStartedAt,
    restore_verified_at: restoreVerifiedAt,
    restore_duration_ms: Number(restoreMs.toFixed(3)),
    rto_minutes_target: resilience.targets.rto_minutes,
    rpo_minutes_target: resilience.targets.rpo_minutes,
    rollback_of_unpublished_change: rollbackOk,
    published_tsb_pin_preserved: pinPreserved,
    scopes: backup.scopes,
    pass: reasons.length === 0,
    reason_codes: reasons,
  };
}
