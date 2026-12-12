import {
  decide,
  issuanceApplies,
  readIssuance,
  readRejection,
  readWorkingData,
  requestIssuance,
  toWorkbenchApplication,
  type IssuanceProjection,
  type PlatformApplication,
} from '../../../../../lib/portal/cases';
import { claimTask, listAvailableTasks, unclaimTask } from '../../../../../lib/portal/tasks';
import { isPublishedOverrideReason } from '../../../../../lib/portal/four-eyes-view';
import { validateRejectRequest } from '../../../../../lib/portal/reject-view';
import {
  currentOfficer,
  isUuid,
  json,
  platform,
  relay,
  crossSiteRefusal,
  tenantIdentifyingRefusal,
} from '../../../../../lib/portal/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

async function load(token: string, id: string) {
  const res = await platform('GET', `/v1/applications/${id}`, { token });
  return { res, app: res.body['application'] as PlatformApplication | undefined };
}

async function openTaskForApplication(
  officer: Parameters<typeof listAvailableTasks>[0],
  applicationId: string,
) {
  const listed = await listAvailableTasks(officer);
  if (!listed.ok) return null;
  const matches = listed.tasks.filter((t) => t.application_id === applicationId);
  if (matches.length === 0) return null;
  // Prefer the approving-desk task when both desks could still list a row for the same case.
  return (
    matches.find((t) => t.assignment.role_code === 'SAMPLE_LAB_APPROVING_AUTHORITY') ??
    matches.find((t) => t.assignment.role_code === 'SAMPLE_LAB_CASE_OFFICER') ??
    matches[0] ??
    null
  );
}

export async function GET(request: Request, ctx: Ctx) {
  const tenancy = tenantIdentifyingRefusal(request);
  if (tenancy) return tenancy;
  const { id } = await ctx.params;
  const officer = await currentOfficer(request);
  if (!officer) return json(401, { error_code: 'SF-AUTH-001', message: 'Sign in to continue' });
  if (!isUuid(id)) return json(404, { error_code: 'SF-SYS-002', message: 'Not found' });
  const { res, app } = await load(officer.token, id);
  if (res.status !== 200 || !app) return relay(res);
  const task = await openTaskForApplication(officer, id);
  return json(200, {
    application: toWorkbenchApplication(
      app,
      await readWorkingData(officer, id),
      await readIssuance(officer, app),
      await readRejection(officer, app),
    ),
    task,
    source: 'PLATFORM',
  });
}

/**
 * Human decision on CMP-015 (`APPROVE` | `REJECT` | `FORWARD`) and optional CMP-017 claim.
 * REJECT requires `confirmed: true` and a published-catalogue `reason_code` (UAT A7).
 * FORWARD is the scrutiny-desk outcome that leaves the case at DECISION_PENDING for the approving
 * desk. After APPROVE the platform issues and publishes (SIMULATED); `ISSUE` retries that.
 */
export async function POST(request: Request, ctx: Ctx) {
  const tenancy = tenantIdentifyingRefusal(request);
  if (tenancy) return tenancy;
  const refusal = crossSiteRefusal(request);
  if (refusal) return refusal;
  const { id } = await ctx.params;
  const officer = await currentOfficer(request);
  if (!officer) return json(401, { error_code: 'SF-AUTH-001', message: 'Sign in to continue' });
  if (!isUuid(id)) return json(404, { error_code: 'SF-SYS-002', message: 'Not found' });
  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    task_id?: unknown;
    reason_code?: unknown;
    confirmed?: unknown;
    /** C1 logged override when same officer also performed ENTER_DECISION_PENDING. */
    override_reason_code?: unknown;
  } | null;
  const action = body?.action;
  if (action !== 'APPROVE' && action !== 'REJECT' && action !== 'ISSUE' && action !== 'FORWARD') {
    return json(400, {
      error_code: 'SF-SYS-003',
      message: 'action must be APPROVE, REJECT, FORWARD or ISSUE',
    });
  }
  let rejectReasonCode: string | undefined;
  if (action === 'REJECT') {
    const reject = validateRejectRequest({
      reason_code: body?.reason_code,
      confirmed: body?.confirmed,
    });
    if (!reject.ok) return json(400, { error_code: 'SF-SYS-003', message: reject.message });
    rejectReasonCode = reject.reason_code;
  }
  let overrideReasonCode: string | undefined;
  if (body?.override_reason_code !== undefined && body.override_reason_code !== null) {
    if (!isPublishedOverrideReason(body.override_reason_code)) {
      return json(400, {
        error_code: 'SF-SYS-003',
        message: 'override_reason_code must be a published SAMPLE_LAB catalogue code',
      });
    }
    overrideReasonCode = body.override_reason_code;
  }
  const { res, app } = await load(officer.token, id);
  if (res.status !== 200 || !app) return relay(res);

  const taskIdToClaim =
    typeof body?.task_id === 'string' && isUuid(body.task_id) && action !== 'ISSUE'
      ? body.task_id
      : null;
  if (taskIdToClaim) {
    const claimed = await claimTask(officer, taskIdToClaim);
    if (!claimed.ok && claimed.res.status !== 409) return relay(claimed.res);
  }

  let decided = app;
  if (action === 'ISSUE') {
    if (!issuanceApplies(app.state)) {
      return json(409, { error_code: 'SF-APP-001', message: 'This case has no recorded approval' });
    }
  } else {
    const outcome = await decide(officer, app, action, rejectReasonCode, overrideReasonCode);
    if (!outcome.ok) {
      // C1: four-eyes (and other) refusals must not leave the desk task CLAIMED/invisible.
      if (taskIdToClaim) {
        await unclaimTask(officer, taskIdToClaim);
      }
      return relay(outcome.res);
    }
    decided = outcome.app;
  }
  let issuance: IssuanceProjection | null = null;
  if (action === 'APPROVE' || action === 'ISSUE') {
    const run = await requestIssuance(officer, decided);
    issuance = run.ok
      ? run.issuance
      : {
          case_state: decided.state,
          credential: null,
          digilocker: { mode: 'SIMULATED', status: 'NOT_REQUESTED' },
          issuance_error: {
            error_code:
              typeof run.res.body['error_code'] === 'string'
                ? run.res.body['error_code']
                : 'SF-SYS-004',
            step: 'REQUEST',
          },
        };
    const latest = await load(officer.token, id);
    if (latest.res.status === 200 && latest.app) decided = latest.app;
  }
  return json(200, {
    application: toWorkbenchApplication(
      decided,
      await readWorkingData(officer, id),
      issuance,
      await readRejection(officer, decided),
    ),
    task: await openTaskForApplication(officer, id),
    source: 'PLATFORM',
  });
}
