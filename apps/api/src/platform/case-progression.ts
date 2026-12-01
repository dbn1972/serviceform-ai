import type { RequestContext } from '@serviceform/contracts';
import type { WorkflowLogger } from './workflow.js';

/**
 * SAMPLE_LAB host glue that keeps CMP-015 and the CMP-016 sequenced graph moving where no human
 * (or payment) step exists. Every step is an ordinary OPA-authorised CMP-015 command by a SYSTEM
 * workload, so the case state machine, outbox and workflow signalling run unchanged:
 *
 *  - zero-fee SUBMIT   -> MARK_RECEIVED -> ENTER_SCRUTINY (scrutiny HUMAN_TASK is then created by
 *                         CMP-016 -> CMP-017; fee > 0 keeps the payment path: ENTER_PAYMENT_PENDING
 *                         then SIM payment CAPTURED -> MARK_RECEIVED -> ENTER_SCRUTINY via
 *                         LabPaymentWorkflowSignalPort)
 *  - RECORD_REJECTED   -> CLOSE
 *  - RECORD_ISSUED     -> CLOSE
 *
 * The glue never records a decision and never decides eligibility; it only performs the clerical
 * transitions the published graph already expects. Failures are logged and never fail the
 * originating command (the committed case state stays authoritative).
 */

export const CASE_PROGRESSION_ROLE = 'SAMPLE_LAB_CASE_PROGRESSION';
export const CASE_PROGRESSION_ACTOR_ID = '0d15ba00-0015-4000-8000-0d15ba000a01';

export interface CaseProgressionCases {
  getApplication(ctx: unknown, applicationId: unknown): Promise<{ status: number; body: unknown }>;
  executeCommand(
    ctx: unknown,
    applicationId: unknown,
    body: unknown,
    key: unknown,
  ): Promise<{ status: number; body: unknown }>;
}

interface CaseSnapshot {
  state: string;
  version: number;
  bindingId: string | null;
}

export type ProgressionStep = { command: string; from: string };

/** Pure plan: which SYSTEM commands (if any) follow a successful citizen/officer command. */
export function progressionPlan(
  command: string | null,
  options: { feeRequired: boolean },
): { from: string; steps: readonly ProgressionStep[] } | null {
  switch (command) {
    case 'SUBMIT':
      if (options.feeRequired) return null;
      return {
        from: 'SUBMITTED',
        steps: [
          { command: 'MARK_RECEIVED', from: 'SUBMITTED' },
          { command: 'ENTER_SCRUTINY', from: 'RECEIVED' },
        ],
      };
    case 'RECORD_REJECTED':
      return { from: 'REJECTED', steps: [{ command: 'CLOSE', from: 'REJECTED' }] };
    case 'RECORD_ISSUED':
      return { from: 'ISSUED', steps: [{ command: 'CLOSE', from: 'ISSUED' }] };
    default:
      return null;
  }
}

function snapshotOf(body: unknown): CaseSnapshot | null {
  const app = (body as { application?: Record<string, unknown> } | undefined)?.application;
  if (!app || typeof app['state'] !== 'string') return null;
  const version = Number(app['aggregate_version']);
  if (!Number.isInteger(version)) return null;
  const pins = app['pins'] as { tenant_service_binding_id?: unknown } | undefined;
  return {
    state: app['state'],
    version,
    bindingId:
      typeof pins?.tenant_service_binding_id === 'string' ? pins.tenant_service_binding_id : null,
  };
}

export class LabCaseProgression {
  constructor(
    private readonly deps: {
      cases: CaseProgressionCases;
      systemCtx: (tenantId: string) => RequestContext;
      /** True when the pinned binding carries a fee > 0 (payment path owns MARK_RECEIVED). */
      feeRequired: (tenantServiceBindingId: string | null) => boolean;
      logger?: WorkflowLogger;
    },
  ) {}

  /** Runs the follow-up SYSTEM commands for `command`. Never throws. */
  async afterCommand(
    tenantId: string,
    applicationId: string,
    command: string | null,
  ): Promise<{ executed: string[] }> {
    const executed: string[] = [];
    try {
      const ctx = this.deps.systemCtx(tenantId);
      const read = await this.deps.cases.getApplication(ctx, applicationId);
      let snap = read.status === 200 ? snapshotOf(read.body) : null;
      if (!snap) return { executed };
      const plan = progressionPlan(command, {
        feeRequired: this.deps.feeRequired(snap.bindingId),
      });
      if (!plan || snap.state !== plan.from) return { executed };
      for (const step of plan.steps) {
        if (snap.state !== step.from) break;
        const res = await this.deps.cases.executeCommand(
          this.deps.systemCtx(tenantId),
          applicationId,
          { command: step.command, expected_state: step.from, expected_version: snap.version },
          `lab-progress:${applicationId}:${step.command}:v${snap.version}`,
        );
        const next = res.status === 200 ? snapshotOf(res.body) : null;
        if (!next) {
          this.deps.logger?.warn(
            { application_id: applicationId, command: step.command, status: res.status },
            'case progression step refused',
          );
          break;
        }
        executed.push(step.command);
        snap = { ...next, bindingId: snap.bindingId };
      }
    } catch (err) {
      this.deps.logger?.warn(
        {
          application_id: applicationId,
          command,
          error: { code: (err as { code?: unknown })?.code ?? 'PROGRESSION_FAILED' },
        },
        'case progression failed',
      );
    }
    return { executed };
  }
}
