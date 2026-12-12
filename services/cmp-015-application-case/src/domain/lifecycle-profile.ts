/**
 * ADR-0009 / B9 — versioned case lifecycle profiles.
 *
 * `certificate@1.0.0` is the data-driven form of the compiled SF-CON-APPLICATION-CASE-SM
 * ALWAYS_LEGAL + policy-gated withdrawal/cancellation tables. CMP-015 continues to execute the
 * compiled machine until a CCR wires profile loading; this module proves byte-for-byte
 * equivalence and does not edit the FROZEN table in place.
 *
 * Licence renew/expiry overlays live in SAMPLE_LAB (`packages/m10-sample-lab`) and must not invent
 * statute or add authoritative CMP-015 states without a later CCR.
 */

import {
  CANCELLATION_SOURCES,
  LEGAL_STATES,
  TRANSITIONS,
  WITHDRAWAL_SOURCES,
  type CaseState,
  type TransitionClass,
  type TransitionCommand,
  type TransitionDef,
} from './model.js';

export const CERTIFICATE_LIFECYCLE_PROFILE_ID = 'certificate' as const;
export const CERTIFICATE_LIFECYCLE_PROFILE_VERSION = '1.0.0' as const;

export type LifecycleProfileId = typeof CERTIFICATE_LIFECYCLE_PROFILE_ID | 'licence';

export interface LifecycleTransition {
  key: string;
  from: CaseState;
  to: CaseState;
  command: TransitionCommand;
  cls: TransitionClass;
}

export interface CaseLifecycleProfile {
  profile_id: LifecycleProfileId;
  version: string;
  /** Semver document key used in SAMPLE_LAB / future CMP-033 refs. */
  document_key: string;
  legal_states: readonly CaseState[];
  transitions: readonly LifecycleTransition[];
  withdrawal_sources: readonly CaseState[];
  cancellation_sources: readonly CaseState[];
  terminal_states: readonly CaseState[];
  human_decision_commands: readonly TransitionCommand[];
  /** True when this profile is the compiled machine snapshot (certificate@1.0.0). */
  compiled_machine_equivalent: boolean;
}

function toLifecycleTransition(def: TransitionDef): LifecycleTransition {
  return {
    key: def.key,
    from: def.from,
    to: def.to,
    command: def.command,
    cls: def.cls,
  };
}

/** Published shape of the current compiled machine — must stay equivalent to TRANSITIONS. */
export const CERTIFICATE_LIFECYCLE_PROFILE_V1: CaseLifecycleProfile = {
  profile_id: CERTIFICATE_LIFECYCLE_PROFILE_ID,
  version: CERTIFICATE_LIFECYCLE_PROFILE_VERSION,
  document_key: 'certificate@1.0.0',
  legal_states: LEGAL_STATES,
  transitions: TRANSITIONS.map(toLifecycleTransition),
  withdrawal_sources: WITHDRAWAL_SOURCES,
  cancellation_sources: CANCELLATION_SOURCES,
  terminal_states: ['CLOSED', 'WITHDRAWN', 'CANCELLED'],
  human_decision_commands: ['RECORD_APPROVED', 'RECORD_REJECTED'],
  compiled_machine_equivalent: true,
};

export interface TransitionMatrixRow {
  key: string;
  from: CaseState;
  to: CaseState;
  command: TransitionCommand;
  cls: TransitionClass;
}

/** Stable sorted transition matrix for golden equivalence tests. */
export function transitionMatrix(
  transitions: readonly LifecycleTransition[] | readonly TransitionDef[],
): TransitionMatrixRow[] {
  return [...transitions]
    .map((t) => ({
      key: t.key,
      from: t.from,
      to: t.to,
      command: t.command,
      cls: t.cls,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

export function matricesEqual(
  left: readonly TransitionMatrixRow[],
  right: readonly TransitionMatrixRow[],
): boolean {
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) {
    const a = left[i];
    const b = right[i];
    if (a === undefined || b === undefined) return false;
    if (
      a.key !== b.key ||
      a.from !== b.from ||
      a.to !== b.to ||
      a.command !== b.command ||
      a.cls !== b.cls
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Golden equivalence: certificate@1.0.0 must match the compiled TRANSITIONS table.
 * Callers refuse promotion of any new profile until this holds.
 */
export function assertCertificateProfileEquivalentToCompiledMachine(
  profile: CaseLifecycleProfile = CERTIFICATE_LIFECYCLE_PROFILE_V1,
): void {
  if (profile.document_key !== 'certificate@1.0.0') {
    throw new Error(`expected certificate@1.0.0, got ${profile.document_key}`);
  }
  if (!profile.compiled_machine_equivalent) {
    throw new Error('certificate@1.0.0 must declare compiled_machine_equivalent');
  }
  const left = transitionMatrix(profile.transitions);
  const right = transitionMatrix(TRANSITIONS);
  if (!matricesEqual(left, right)) {
    throw new Error('certificate@1.0.0 transition matrix differs from compiled TRANSITIONS');
  }
  if (profile.legal_states.join('|') !== LEGAL_STATES.join('|')) {
    throw new Error('certificate@1.0.0 legal_states differ from LEGAL_STATES');
  }
  if (profile.withdrawal_sources.join('|') !== WITHDRAWAL_SOURCES.join('|')) {
    throw new Error('certificate@1.0.0 withdrawal_sources differ from WITHDRAWAL_SOURCES');
  }
  if (profile.cancellation_sources.join('|') !== CANCELLATION_SOURCES.join('|')) {
    throw new Error('certificate@1.0.0 cancellation_sources differ from CANCELLATION_SOURCES');
  }
}

/** Default profile for all services until a binding carries a different ref (CCR follow-up). */
export function defaultLifecycleProfile(): CaseLifecycleProfile {
  return CERTIFICATE_LIFECYCLE_PROFILE_V1;
}
