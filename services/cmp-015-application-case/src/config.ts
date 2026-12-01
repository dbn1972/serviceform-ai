import { resolveFourEyesMode, type FourEyesMode } from './domain/four-eyes.js';
import {
  resolveDuplicatePolicy,
  type DuplicatePolicy,
} from './domain/duplicate-policy.js';
import { Cmp015Error, detail } from './errors.js';

export const DEPLOYMENT_ENVIRONMENTS = [
  'LOCAL',
  'CI',
  'DEVELOPMENT',
  'SIT',
  'PERFORMANCE',
  'UAT',
  'PREPROD',
  'PRODUCTION',
] as const;
export type DeploymentEnvironment = (typeof DEPLOYMENT_ENVIRONMENTS)[number];

const SIMULATION_ENVIRONMENTS: readonly DeploymentEnvironment[] = [
  'LOCAL',
  'CI',
  'DEVELOPMENT',
  'SIT',
  'PERFORMANCE',
];

export interface Cmp015Config {
  environment: DeploymentEnvironment;
  /** C1 — platform default OVERRIDE; SAMPLE_LAB may ALLOW via overlay. */
  fourEyesMode?: FourEyesMode;
  /** C8 — warn on issued, block second in-progress by default. */
  duplicatePolicy?: DuplicatePolicy;
}

/** Fully resolved runtime config (defaults filled by ApplicationCaseService). */
export interface ResolvedCmp015Config {
  environment: DeploymentEnvironment;
  fourEyesMode: FourEyesMode;
  duplicatePolicy: DuplicatePolicy;
}

export function loadConfig(
  env: Record<string, string | undefined> = process.env,
): ResolvedCmp015Config {
  const raw = env['SF_ENVIRONMENT'];
  const value = raw === undefined || raw.length === 0 ? 'LOCAL' : raw;
  if (!(DEPLOYMENT_ENVIRONMENTS as readonly string[]).includes(value)) {
    throw new Cmp015Error('SF-SYS-003', { details: detail('SF_ENVIRONMENT_INVALID') });
  }
  return {
    environment: value as DeploymentEnvironment,
    fourEyesMode: resolveFourEyesMode(env),
    duplicatePolicy: resolveDuplicatePolicy(env),
  };
}

/**
 * Constitution #22 / INT-013: a SIMULATED adapter is refused outside simulation environments and
 * always in PRODUCTION. Ports mark themselves with `simulation: 'SIMULATED'`.
 */
export function assertPortAllowed(
  port: object,
  environment: DeploymentEnvironment,
  label: string,
): void {
  const simulated = (port as { simulation?: unknown }).simulation === 'SIMULATED';
  if (!simulated) return;
  if (environment === 'PRODUCTION') {
    throw new Cmp015Error('SF-SYS-003', {
      details: detail(`${label}_PRODUCTION_SIMULATED_FORBIDDEN`),
    });
  }
  if (!SIMULATION_ENVIRONMENTS.includes(environment)) {
    throw new Cmp015Error('SF-SYS-003', { details: detail(`${label}_SIMULATED_ENV_FORBIDDEN`) });
  }
}
