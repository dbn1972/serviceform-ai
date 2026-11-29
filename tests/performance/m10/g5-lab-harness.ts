/**
 * SAMPLE_LAB G5 micro-harness — measures lab p95 / RPS / error rate against load-profile.yaml.
 * Not a production soak. CERTIFIED=false. G6=false. production_sla_claim=false.
 */
import { timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import {
  labArtifactHash,
  proveLabTsbEngSeal,
  SAMPLE_LAB_TSB_SEAL_CATALOGUE,
  sampleLabResidencePins,
} from '../../../packages/m10-sample-lab/src/tsb-seal-catalogue.ts';

export type G5LoadProfile = {
  status: string;
  scope: string;
  production_sla_claim: boolean;
  g5_pass_claimed: boolean;
  lab_g5_ready: boolean;
  targets: {
    p95_latency_ms: number;
    sustained_rps: number;
    soak_duration_minutes: number;
    error_budget_percent: number;
  };
  environment: {
    perf_cell: string;
    critical_connector_mode: string;
  };
};

export type G5LabResult = {
  CERTIFIED: false;
  g6: false;
  g5_pass_claimed: false;
  production_sla_claim: false;
  scope: 'SAMPLE_LAB';
  perf_cell: string;
  samples: number;
  measured_p95_ms: number;
  measured_rps: number;
  error_rate_percent: number;
  soak_seconds: number;
  targets: G5LoadProfile['targets'];
  pass: boolean;
  reason_codes: string[];
};

const HERE = dirname(fileURLToPath(import.meta.url));
export const LOAD_PROFILE_PATH = join(HERE, 'load-profile.yaml');

/** Strip inline YAML comment without RegExp. */
function stripInlineComment(value: string): string {
  const hash = value.indexOf(' #');
  return (hash >= 0 ? value.slice(0, hash) : value).trim();
}

/** Minimal YAML scalar reader — line scan only (no RegExp constructor). */
function yamlScalar(text: string, key: string): string {
  const prefix = `${key}:`;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trimStart();
    if (!line.startsWith(prefix)) continue;
    return stripInlineComment(line.slice(prefix.length).trimStart());
  }
  throw new Error(`missing ${key}`);
}

function yamlNumber(text: string, key: string): number {
  const raw = yamlScalar(text, key);
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`non-numeric ${key}: ${raw}`);
  return n;
}

function yamlBool(text: string, key: string): boolean {
  return yamlScalar(text, key) === 'true';
}

function hashesEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** Minimal YAML subset reader for this profile (no external YAML dep in harness). */
export function parseLoadProfileYaml(text: string): G5LoadProfile {
  return {
    status: yamlScalar(text, 'status'),
    scope: yamlScalar(text, 'scope'),
    production_sla_claim: yamlBool(text, 'production_sla_claim'),
    g5_pass_claimed: yamlBool(text, 'g5_pass_claimed'),
    lab_g5_ready: yamlBool(text, 'lab_g5_ready'),
    targets: {
      p95_latency_ms: yamlNumber(text, 'p95_latency_ms'),
      sustained_rps: yamlNumber(text, 'sustained_rps'),
      soak_duration_minutes: yamlNumber(text, 'soak_duration_minutes'),
      error_budget_percent: yamlNumber(text, 'error_budget_percent'),
    },
    environment: {
      perf_cell: yamlScalar(text, 'perf_cell'),
      critical_connector_mode: yamlScalar(text, 'critical_connector_mode'),
    },
  };
}

export function loadG5Profile(path = LOAD_PROFILE_PATH): G5LoadProfile {
  return parseLoadProfileYaml(readFileSync(path, 'utf8'));
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return Number.POSITIVE_INFINITY;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  const value = sorted[Math.max(0, idx)];
  if (value === undefined) return Number.POSITIVE_INFINITY;
  return value;
}

/** One SAMPLE_LAB work unit: pin-graph hash + eng-seal prove (mutation gate). */
function labWorkUnit(): void {
  const target = SAMPLE_LAB_TSB_SEAL_CATALOGUE.targets[0];
  if (!target) throw new Error('missing SAMPLE_LAB seal target');
  const pins = sampleLabResidencePins();
  const hash = labArtifactHash({
    binding_key: target.binding_key,
    offering_ref: target.offering_ref,
    metadata_bundle_ref: target.metadata_bundle_ref,
    pins,
  });
  if (!hashesEqual(hash, target.artifact_hash)) throw new Error('HASH_MISMATCH');
  const att = proveLabTsbEngSeal({
    environment: 'CI',
    binding: {
      binding_id: target.tenant_service_binding_id,
      catalogue_id: target.catalogue_id,
      binding_key: target.binding_key,
      offering_ref: target.offering_ref,
      metadata_bundle_ref: target.metadata_bundle_ref,
      status: 'PUBLISHED',
      pins,
      artifact_hash: target.artifact_hash,
    },
  });
  if (!att.lab_eng_sealed) throw new Error(`SEAL_FAIL:${att.reason_codes.join(',')}`);
}

/**
 * Run SAMPLE_LAB micro-soak. Duration capped to profile soak_duration_minutes
 * but CI evidence typically uses the full minute only when READY=1.
 */
export function runSampleLabG5Harness(opts?: {
  profile?: G5LoadProfile;
  /** Override soak seconds (default = profile minutes * 60, max 60 for unit tests). */
  soak_seconds?: number;
}): G5LabResult {
  const profile = opts?.profile ?? loadG5Profile();
  const reasons: string[] = [];

  if (profile.scope !== 'SAMPLE_LAB') reasons.push('SCOPE_NOT_SAMPLE_LAB');
  if (profile.status !== 'SAMPLE_LAB_AUTHORIZED') reasons.push('STATUS_NOT_AUTHORIZED');
  if (profile.production_sla_claim) reasons.push('PRODUCTION_SLA_CLAIM_FORBIDDEN');
  if (profile.g5_pass_claimed) reasons.push('G5_PASS_CLAIM_FORBIDDEN');
  if (profile.environment.perf_cell !== 'SAMPLE_LAB_LOCAL_CI') reasons.push('PERF_CELL_NOT_LAB');
  if (profile.environment.critical_connector_mode === 'REAL' && profile.scope === 'SAMPLE_LAB') {
    // Lab cell may use SIMULATED; REAL is owner PRODUCTION path.
  }

  const soakSeconds =
    opts?.soak_seconds ?? Math.min(60, Math.max(1, profile.targets.soak_duration_minutes * 60));

  const latencies: number[] = [];
  let errors = 0;
  const wallStart = performance.now();
  const deadline = wallStart + soakSeconds * 1000;

  while (performance.now() < deadline) {
    const t0 = performance.now();
    try {
      labWorkUnit();
    } catch {
      errors += 1;
    }
    latencies.push(performance.now() - t0);
  }

  const wallMs = performance.now() - wallStart;
  const sorted = [...latencies].sort((a, b) => a - b);
  const measuredP95 = percentile(sorted, 95);
  const measuredRps = latencies.length / (wallMs / 1000);
  const errorRate = latencies.length === 0 ? 100 : (errors / latencies.length) * 100;

  if (measuredP95 > profile.targets.p95_latency_ms) reasons.push('P95_EXCEEDED');
  if (measuredRps < profile.targets.sustained_rps) reasons.push('RPS_BELOW_TARGET');
  if (errorRate > profile.targets.error_budget_percent) reasons.push('ERROR_BUDGET_EXCEEDED');

  return {
    CERTIFIED: false,
    g6: false,
    g5_pass_claimed: false,
    production_sla_claim: false,
    scope: 'SAMPLE_LAB',
    perf_cell: profile.environment.perf_cell,
    samples: latencies.length,
    measured_p95_ms: Number(measuredP95.toFixed(3)),
    measured_rps: Number(measuredRps.toFixed(3)),
    error_rate_percent: Number(errorRate.toFixed(4)),
    soak_seconds: soakSeconds,
    targets: profile.targets,
    pass: reasons.length === 0,
    reason_codes: reasons,
  };
}
