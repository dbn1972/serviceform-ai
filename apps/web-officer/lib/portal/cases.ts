import { platform, type Officer, type PlatformResponse } from './platform';
import type { CasePinGraph } from './pin-view';
import {
  rejectionFromTransitions,
  type RecordedRejection,
} from '@serviceform/m10-sample-lab/reject-reason-catalogue';

export type { CasePinGraph } from './pin-view';
export { orderedCasePins, PIN_DISPLAY_ORDER, PIN_LABELS } from './pin-view';

export interface PlatformApplication {
  application_id: string;
  state: string;
  aggregate_version: number;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  pins?: CasePinGraph;
  pin_graph_hash?: string;
}

/**
 * SAMPLE_LAB form-version → catalogue map for queue labels (CCR-M11-001).
 * Kept local so the officer shell does not take a Studio templates dependency;
 * citizen portal resolves via @serviceform/service-templates.
 */
const LAB_FORM_CATALOGUE: Record<string, string> = {
  '0d15ba00-0010-4000-8000-0d15ba000010': 'IND-SOC-002',
  '0d15ba00-0019-4000-8000-0d15ba000019': 'IND-SOC-002',
  '7e3a0031-0001-4000-8000-00000000031a': 'IND-SOC-031',
  '7e3a0001-0001-4000-8000-00000000001a': 'IND-SOC-001',
  '7e3ac001-0001-4000-8000-0000000c001a': 'IND-CIV-001',
  '0f1015d4-fb7c-441b-ab16-4310fdf0fe25': 'IND-AGR-002',
  '71259f27-72ff-4dce-a7b2-b9d924c00c4b': 'IND-EDU-004',
  'd42abebf-cf6f-42b6-ade4-f34b34c2aa34': 'IND-SOC-003',
  'a3294981-85bf-4de6-a953-431f86a9729d': 'IND-EDU-002',
  'e816a086-a5cd-4ae5-a087-95c5c76e1545': 'IND-BTP-001',
  '6478596a-fb41-4c3d-a6dd-9338a3e75f0a': 'IND-AGR-010',
  'ada2d554-066e-4eba-a6aa-0a7c7e0b2e49': 'IND-LAB-019',
  'f80e45c3-de79-4961-ad7f-7cfa2fa34695': 'IND-ULB-007',
  '9b81ac58-1ff2-4ca5-a31f-4c6033c19d2f': 'IND-ENV-002',
};

export type DecisionAction = 'APPROVE' | 'REJECT' | 'FORWARD';

/** Host projection of CMP-022 issuance and CMP-012 publish (CCR-M10-003). */
export interface IssuanceProjection {
  case_state: string;
  credential: { credential_id: string; lifecycle_status: string } | null;
  digilocker: { mode: string; status: string; provider_transaction_ref?: string };
  issuance_error?: { error_code: string; step: string };
}

const POST_APPROVAL_STATES = ['APPROVED', 'SIGNING_PENDING', 'ISSUED', 'CLOSED'];

/** Officer-visible status derived from the CMP-015 state (no state is invented here). */
export function workbenchStatus(
  state: string,
  issuance: Pick<IssuanceProjection, 'credential'> | null = null,
): string {
  // A5: the host closes an issued case (ISSUED -> CLOSED) so the workflow completes; the issued
  // credential keeps the desk-facing status ISSUED (platform_state still reports CLOSED).
  if (state === 'CLOSED' && issuance?.credential?.lifecycle_status === 'ISSUED') return 'ISSUED';
  if (['DRAFT', 'READY_TO_SUBMIT'].includes(state)) return 'DRAFT';
  if (['APPROVED', 'SIGNING_PENDING'].includes(state)) return 'APPROVED';
  if (state === 'REJECTED') return 'REJECTED';
  if (['WITHDRAWN', 'CANCELLED', 'DEFICIENCY_RAISED', 'CITIZEN_RESPONSE'].includes(state))
    return state;
  if (['ISSUED', 'CLOSED'].includes(state)) return state;
  return 'SUBMITTED';
}

/** Catalogue id from the case form pin when known (CCR-M11-001); no IND-SOC-002 hard-code. */
export function catalogueIdForOfficerCase(app: PlatformApplication): string | undefined {
  const formVersionId = app.pins?.form_version_id;
  return formVersionId ? LAB_FORM_CATALOGUE[formVersionId] : undefined;
}

export function toWorkbenchApplication(
  app: PlatformApplication,
  data: Record<string, unknown> | null,
  issuance: IssuanceProjection | null = null,
  rejection: RecordedRejection | null = null,
) {
  const catalogueId = catalogueIdForOfficerCase(app);
  return {
    ...(data ?? {}),
    // Every submitted answer, unmodified, for the officer review screen (UAT A6).
    answers: data ?? {},
    id: app.application_id,
    ...(catalogueId ? { catalogue_id: catalogueId } : {}),
    status: workbenchStatus(app.state, issuance),
    platform_state: app.state,
    aggregate_version: app.aggregate_version,
    created_at: app.created_at,
    submitted_at: app.submitted_at,
    // Constitution #9: case keeps exact published pins; UI must surface them (no silent repoint).
    ...(app.pins ? { pins: { ...app.pins }, silent_repoint_forbidden: true as const } : {}),
    ...(app.pin_graph_hash ? { pin_graph_hash: app.pin_graph_hash } : {}),
    source: 'PLATFORM',
    eligibility: 'NOT_EVALUATED',
    digilocker: issuance?.digilocker ?? { mode: 'SIMULATED', status: 'NOT_REQUESTED' },
    ...(issuance?.credential ? { credential_id: issuance.credential.credential_id } : {}),
    ...(issuance?.issuance_error ? { issuance_error: issuance.issuance_error } : {}),
    ...(rejection
      ? { rejection_reason_code: rejection.reason_code, rejection_reason: rejection.label }
      : {}),
  };
}

/** Recorded REJECT reason from the CMP-015 transition trail; null unless the case is rejected. */
export async function readRejection(
  officer: Officer,
  app: PlatformApplication,
): Promise<RecordedRejection | null> {
  if (app.state !== 'REJECTED' && app.state !== 'CLOSED') return null;
  const res = await platform('GET', `/v1/applications/${app.application_id}/transitions`, {
    token: officer.token,
  });
  if (res.status !== 200 || !Array.isArray(res.body['transitions'])) return null;
  return rejectionFromTransitions(res.body['transitions'] as Record<string, unknown>[]);
}

export function issuanceApplies(state: string): boolean {
  return POST_APPROVAL_STATES.includes(state);
}

/** `GET /v1/applications/{id}/issuance`; null when the case is not past approval or on error. */
export async function readIssuance(
  officer: Officer,
  app: PlatformApplication,
): Promise<IssuanceProjection | null> {
  if (!issuanceApplies(app.state)) return null;
  const res = await platform('GET', `/v1/applications/${app.application_id}/issuance`, {
    token: officer.token,
  });
  return res.status === 200 ? (res.body as unknown as IssuanceProjection) : null;
}

/**
 * Asks the platform to run (or resume) post-approval issuance: SYSTEM signing, credential issue
 * and SIMULATED DigiLocker publish. The officer's HUMAN approval is already recorded and is never
 * undone by an issuance or publish failure.
 */
export async function requestIssuance(
  officer: Officer,
  app: PlatformApplication,
): Promise<{ ok: true; issuance: IssuanceProjection } | { ok: false; res: PlatformResponse }> {
  const res = await platform('POST', `/v1/applications/${app.application_id}/issuance`, {
    token: officer.token,
    body: {},
  });
  return res.status === 200
    ? { ok: true, issuance: res.body as unknown as IssuanceProjection }
    : { ok: false, res };
}

export async function readWorkingData(officer: Officer, id: string) {
  const res = await platform('GET', `/v1/applications/${id}/working-data`, {
    token: officer.token,
  });
  const wd = res.body['working_data'] as { data?: Record<string, unknown> } | undefined;
  return res.status === 200 && wd?.data ? wd.data : null;
}

/**
 * Officer-driven case commands remain OPA-authorized HUMAN actions on CMP-015. CMP-016 Temporal
 * sequences WAIT/HUMAN_TASK nodes after each commit and creates/closes CMP-017 tasks from the
 * Studio graph assignment (role_code + org + jurisdiction). FORWARD stops at DECISION_PENDING
 * for the approving desk; APPROVE/REJECT record the final human decision (Constitution #20).
 *
 * C2: scrutiny must forward first — APPROVE/REJECT never auto-enter DECISION_PENDING.
 */
const FORWARD_INTAKE: Record<string, string> = {
  SUBMITTED: 'MARK_RECEIVED',
  RECEIVED: 'ENTER_SCRUTINY',
  // After citizen deficiency response, resume scrutiny before a human forward.
  CITIZEN_RESPONSE: 'ENTER_SCRUTINY',
  UNDER_SCRUTINY: 'ENTER_DECISION_PENDING',
};

export async function decide(
  officer: Officer,
  start: PlatformApplication,
  action: DecisionAction,
  /** Published reject-catalogue code; required for REJECT, stored on the case transition. */
  rejectReasonCode?: string,
  /** C1 logged override when the same officer also performed scrutiny (OVERRIDE mode). */
  overrideReasonCode?: string,
): Promise<{ ok: true; app: PlatformApplication } | { ok: false; res: PlatformResponse }> {
  if (action === 'REJECT' && !rejectReasonCode) {
    return {
      ok: false,
      res: {
        status: 400,
        body: { error_code: 'SF-SYS-003', message: 'A rejection reason is required' },
      },
    };
  }
  let app = start;
  if (action === 'FORWARD') {
    for (let guard = 0; guard < 4 && FORWARD_INTAKE[app.state]; guard += 1) {
      const step = await command(officer, app, {
        command: FORWARD_INTAKE[app.state] as string,
      });
      if (!step.ok) return step;
      app = step.app;
    }
    if (app.state !== 'DECISION_PENDING') {
      return {
        ok: false,
        res: {
          status: 409,
          body: {
            error_code: 'SF-APP-001',
            message: 'This case could not be forwarded to the approving desk',
          },
        },
      };
    }
    return { ok: true, app };
  }
  // C2: no back-door — approving actions require DECISION_PENDING already.
  if (app.state !== 'DECISION_PENDING') {
    return {
      ok: false,
      res: {
        status: 409,
        body: {
          error_code: 'SF-APP-001',
          message: 'This case is still with scrutiny and is not awaiting a decision',
        },
      },
    };
  }
  return command(officer, app, {
    command: action === 'APPROVE' ? 'RECORD_APPROVED' : 'RECORD_REJECTED',
    decision: { decision_maker: 'HUMAN' },
    ...(action === 'REJECT' ? { reason_code: rejectReasonCode } : {}),
    ...(overrideReasonCode ? { override_reason_code: overrideReasonCode } : {}),
  });
}

async function command(
  officer: Officer,
  app: PlatformApplication,
  body: Record<string, unknown>,
): Promise<{ ok: true; app: PlatformApplication } | { ok: false; res: PlatformResponse }> {
  const res = await platform('POST', `/v1/applications/${app.application_id}/commands`, {
    token: officer.token,
    idempotent: true,
    body: { ...body, expected_state: app.state, expected_version: app.aggregate_version },
  });
  const next = res.body['application'] as PlatformApplication | undefined;
  return res.status === 200 && next ? { ok: true, app: next } : { ok: false, res };
}
