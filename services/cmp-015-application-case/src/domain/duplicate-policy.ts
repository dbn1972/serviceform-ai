/**
 * C8 — duplicate application policy (metadata-driven; no named-service branching).
 * Default: warn on issued, block a second in-progress case for the same service + applicant.
 */

import type { CaseState } from './model.js';

export type DuplicateIssuedAction = 'WARN' | 'BLOCK' | 'ALLOW';
export type DuplicateInProgressAction = 'WARN' | 'BLOCK' | 'ALLOW';

export interface DuplicatePolicy {
  on_issued: DuplicateIssuedAction;
  on_in_progress: DuplicateInProgressAction;
  /** Label only — never treat as statute. */
  policy_kind: 'PLATFORM_DEFAULT' | 'SAMPLE_LAB_DUMMY' | 'TENANT_OVERLAY';
}

export const PLATFORM_DEFAULT_DUPLICATE_POLICY: DuplicatePolicy = {
  on_issued: 'WARN',
  on_in_progress: 'BLOCK',
  policy_kind: 'PLATFORM_DEFAULT',
};

/** Authoritative CMP-015 states that count as "in progress" for duplicate blocking. */
export const IN_PROGRESS_CASE_STATES: readonly CaseState[] = [
  'SUBMITTED',
  'PAYMENT_PENDING',
  'RECEIVED',
  'UNDER_SCRUTINY',
  'DEFICIENCY_RAISED',
  'CITIZEN_RESPONSE',
  'VERIFICATION',
  'DECISION_PENDING',
  'APPROVED',
  'SIGNING_PENDING',
];

export const ISSUED_CASE_STATES: readonly CaseState[] = ['ISSUED'];

export interface DuplicateMatch {
  application_id: string;
  state: CaseState;
  kind: 'ISSUED' | 'IN_PROGRESS';
}

export interface DuplicateDecision {
  allowed: boolean;
  detail_code:
    | 'DUPLICATE_OK'
    | 'DUPLICATE_IN_PROGRESS_BLOCKED'
    | 'DUPLICATE_ISSUED_BLOCKED'
    | 'DUPLICATE_ISSUED_WARN'
    | 'DUPLICATE_IN_PROGRESS_WARN';
  match: DuplicateMatch | null;
}

export function parseDuplicatePolicy(raw: unknown): DuplicatePolicy {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...PLATFORM_DEFAULT_DUPLICATE_POLICY };
  }
  const v = raw as Record<string, unknown>;
  const onIssued =
    v['on_issued'] === 'WARN' || v['on_issued'] === 'BLOCK' || v['on_issued'] === 'ALLOW'
      ? v['on_issued']
      : PLATFORM_DEFAULT_DUPLICATE_POLICY.on_issued;
  const onInProgress =
    v['on_in_progress'] === 'WARN' ||
    v['on_in_progress'] === 'BLOCK' ||
    v['on_in_progress'] === 'ALLOW'
      ? v['on_in_progress']
      : PLATFORM_DEFAULT_DUPLICATE_POLICY.on_in_progress;
  const kind =
    v['policy_kind'] === 'SAMPLE_LAB_DUMMY' || v['policy_kind'] === 'TENANT_OVERLAY'
      ? v['policy_kind']
      : 'PLATFORM_DEFAULT';
  return { on_issued: onIssued, on_in_progress: onInProgress, policy_kind: kind };
}

export function resolveDuplicatePolicy(
  env: Record<string, string | undefined> = process.env,
): DuplicatePolicy {
  const issued = (env['SF_CMP015_DUPLICATE_ON_ISSUED'] ?? '').trim().toUpperCase();
  const inProgress = (env['SF_CMP015_DUPLICATE_ON_IN_PROGRESS'] ?? '').trim().toUpperCase();
  const base = { ...PLATFORM_DEFAULT_DUPLICATE_POLICY };
  if (issued === 'WARN' || issued === 'BLOCK' || issued === 'ALLOW') base.on_issued = issued;
  if (inProgress === 'WARN' || inProgress === 'BLOCK' || inProgress === 'ALLOW') {
    base.on_in_progress = inProgress;
  }
  return base;
}

export function evaluateDuplicateSubmit(input: {
  policy: DuplicatePolicy;
  existing: readonly { application_id: string; state: CaseState }[];
  excludeApplicationId: string;
}): DuplicateDecision {
  const others = input.existing.filter((c) => c.application_id !== input.excludeApplicationId);
  const inProgress = others.find((c) =>
    (IN_PROGRESS_CASE_STATES as readonly string[]).includes(c.state),
  );
  if (inProgress) {
    const match: DuplicateMatch = {
      application_id: inProgress.application_id,
      state: inProgress.state,
      kind: 'IN_PROGRESS',
    };
    if (input.policy.on_in_progress === 'BLOCK') {
      return { allowed: false, detail_code: 'DUPLICATE_IN_PROGRESS_BLOCKED', match };
    }
    if (input.policy.on_in_progress === 'WARN') {
      return { allowed: true, detail_code: 'DUPLICATE_IN_PROGRESS_WARN', match };
    }
    return { allowed: true, detail_code: 'DUPLICATE_OK', match: null };
  }
  const issued = others.find((c) => (ISSUED_CASE_STATES as readonly string[]).includes(c.state));
  if (issued) {
    const match: DuplicateMatch = {
      application_id: issued.application_id,
      state: issued.state,
      kind: 'ISSUED',
    };
    if (input.policy.on_issued === 'BLOCK') {
      return { allowed: false, detail_code: 'DUPLICATE_ISSUED_BLOCKED', match };
    }
    if (input.policy.on_issued === 'WARN') {
      return { allowed: true, detail_code: 'DUPLICATE_ISSUED_WARN', match };
    }
    return { allowed: true, detail_code: 'DUPLICATE_OK', match: null };
  }
  return { allowed: true, detail_code: 'DUPLICATE_OK', match: null };
}
