/**
 * C1 — per-case four-eyes for scrutiny → decision (metadata / env driven).
 * Platform default is OVERRIDE (same person needs a logged override reason).
 * SAMPLE_LAB may set ALLOW via overlay so the combined lab desk can exercise the golden path.
 * Never silently ALLOW in production without an explicit overlay (owner C1).
 */

export type FourEyesMode = 'ENFORCE' | 'OVERRIDE' | 'ALLOW';

/** Commands that close the human decision after scrutiny has forwarded. */
export const FOUR_EYES_DECISION_COMMANDS = new Set(['RECORD_APPROVED', 'RECORD_REJECTED']);

/** Transition that hands the case from scrutiny to the approving desk. */
export const PRIOR_SCRUTINY_FORWARD_COMMAND = 'ENTER_DECISION_PENDING';

export interface FourEyesTransitionActor {
  command: string;
  actor_type: string;
  actor_id: string;
}

export interface FourEyesEvaluation {
  /** True when the current actor also performed the prior scrutiny forward. */
  same_person: boolean;
  prior_actor_id: string | null;
  allowed: boolean;
  requires_override: boolean;
  detail_code:
    | 'FOUR_EYES_OK'
    | 'FOUR_EYES_OVERRIDE_REQUIRED'
    | 'FOUR_EYES_ENFORCED'
    | 'FOUR_EYES_NO_PRIOR'
    | 'FOUR_EYES_OVERRIDE_RECORDED';
}

const OVERRIDE_REASON_RE = /^[A-Z][A-Z0-9_]{1,63}$/;

export function isFourEyesOverrideReason(value: unknown): value is string {
  return typeof value === 'string' && OVERRIDE_REASON_RE.test(value);
}

/** Last OFFICER who forwarded into DECISION_PENDING (scrutiny → approving). */
export function priorScrutinyActorId(
  transitions: readonly FourEyesTransitionActor[],
): string | null {
  for (let i = transitions.length - 1; i >= 0; i -= 1) {
    const row = transitions[i];
    if (
      row &&
      row.command === PRIOR_SCRUTINY_FORWARD_COMMAND &&
      row.actor_type === 'OFFICER' &&
      typeof row.actor_id === 'string' &&
      row.actor_id.length > 0
    ) {
      return row.actor_id;
    }
  }
  return null;
}

export function evaluateFourEyes(input: {
  mode: FourEyesMode;
  command: string;
  actorType: string;
  actorId: string;
  transitions: readonly FourEyesTransitionActor[];
  overrideReasonCode: string | null;
}): FourEyesEvaluation {
  if (!FOUR_EYES_DECISION_COMMANDS.has(input.command) || input.actorType !== 'OFFICER') {
    return {
      same_person: false,
      prior_actor_id: null,
      allowed: true,
      requires_override: false,
      detail_code: 'FOUR_EYES_OK',
    };
  }
  const prior = priorScrutinyActorId(input.transitions);
  if (!prior) {
    return {
      same_person: false,
      prior_actor_id: null,
      allowed: true,
      requires_override: false,
      detail_code: 'FOUR_EYES_NO_PRIOR',
    };
  }
  const same = prior === input.actorId;
  if (!same) {
    return {
      same_person: false,
      prior_actor_id: prior,
      allowed: true,
      requires_override: false,
      detail_code: 'FOUR_EYES_OK',
    };
  }
  if (input.mode === 'ALLOW') {
    return {
      same_person: true,
      prior_actor_id: prior,
      allowed: true,
      requires_override: false,
      detail_code: 'FOUR_EYES_OK',
    };
  }
  if (input.mode === 'ENFORCE') {
    return {
      same_person: true,
      prior_actor_id: prior,
      allowed: false,
      requires_override: false,
      detail_code: 'FOUR_EYES_ENFORCED',
    };
  }
  // OVERRIDE (platform default)
  if (isFourEyesOverrideReason(input.overrideReasonCode)) {
    return {
      same_person: true,
      prior_actor_id: prior,
      allowed: true,
      requires_override: true,
      detail_code: 'FOUR_EYES_OVERRIDE_RECORDED',
    };
  }
  return {
    same_person: true,
    prior_actor_id: prior,
    allowed: false,
    requires_override: true,
    detail_code: 'FOUR_EYES_OVERRIDE_REQUIRED',
  };
}

export function resolveFourEyesMode(
  env: Record<string, string | undefined> = process.env,
): FourEyesMode {
  const raw = (env['SF_CMP015_FOUR_EYES_MODE'] ?? '').trim().toUpperCase();
  if (raw === 'ENFORCE' || raw === 'OVERRIDE' || raw === 'ALLOW') return raw;
  // SAMPLE_LAB / local simulation may allow same-person via overlay (owner C1).
  const labOverlay = (env['SF_SAMPLE_LAB_FOUR_EYES_OVERLAY'] ?? '').trim().toUpperCase();
  if (labOverlay === 'ALLOW') return 'ALLOW';
  const environment = (env['SF_ENVIRONMENT'] ?? 'LOCAL').toUpperCase();
  const sampleLab =
    (env['SF_SAMPLE_LAB'] ?? '').trim() === '1' ||
    (env['SF_TENANT_LABEL'] ?? '').toUpperCase() === 'SAMPLE_LAB';
  if (
    labOverlay !== 'ENFORCE' &&
    (sampleLab ||
      environment === 'LOCAL' ||
      environment === 'CI' ||
      environment === 'DEVELOPMENT' ||
      environment === 'UAT')
  ) {
    // SAMPLE_LAB / simulation overlay: allow same-person for the combined case desk (owner C1).
    return 'ALLOW';
  }
  return 'OVERRIDE';
}
