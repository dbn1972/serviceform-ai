import { randomUUID } from 'node:crypto';
import { assistiveEnvelope, type AiGatewayPort } from '@serviceform/ai-assistants';
import type { AuthorizationPort } from '../authz.js';
import type { TenantContext } from '../context.js';
import {
  assertFieldCode,
  assertFormVersionRef,
  enforceAssistiveOutput,
  parseAssistKind,
} from '../domain/guard.js';
import { toView, type AssistSessionView } from '../domain/model.js';
import type { AssistKind } from '../domain/kinds.js';
import { Cmp010Error } from '../errors.js';
import type { AssistSessionRepository } from '../repo/types.js';

export interface FormAssistantDeps {
  repo: AssistSessionRepository;
  authz: AuthorizationPort;
  gateway: AiGatewayPort;
  clock?: () => Date;
}

export interface CreateSessionCommand {
  form_version_ref: string;
  field_code: string;
  idempotency_key: string;
}

export interface InvokeCommand {
  session_id: string;
  assist_kind: string;
  /** Optional coded suggestion candidate list (never binding outcomes). */
  allowed_suggestion_codes?: string[];
  locale?: string;
}

function toGatewayCtx(ctx: TenantContext) {
  return {
    tenant_id: ctx.tenant_id,
    cell_id: ctx.cell_id,
    actor: {
      type: ctx.actor.type as 'CITIZEN' | 'OFFICER' | 'SYSTEM' | 'INTEGRATION' | 'PRIVILEGED_ADMIN',
      id: ctx.actor.id,
    },
    roles: ctx.roles,
    jurisdiction_ids: ctx.jurisdiction_ids,
    auth_assurance:
      (ctx.auth_assurance as 'NONE' | 'OTP' | 'PASSWORD' | 'MFA' | 'WORKLOAD_IDENTITY') ?? 'OTP',
    purpose: ctx.purpose ?? 'FORM_ASSISTANCE',
    correlation_id: ctx.correlation_id,
    trace_id: ctx.trace_id,
  };
}

export class FormAssistantService {
  private readonly clock: () => Date;

  constructor(private readonly deps: FormAssistantDeps) {
    this.clock = deps.clock ?? (() => new Date());
  }

  async createSession(ctx: TenantContext, cmd: CreateSessionCommand): Promise<AssistSessionView> {
    assertFormVersionRef(cmd.form_version_ref);
    assertFieldCode(cmd.field_code);
    if (!/^[A-Za-z0-9_.:-]{8,128}$/.test(cmd.idempotency_key)) {
      throw new Cmp010Error('SF-SYS-003', {
        details: [{ code: 'INVALID_IDEMPOTENCY_KEY', pointer: '/idempotency_key' }],
      });
    }

    const allowed = await this.deps.authz.authorize({
      tenant_id: ctx.tenant_id,
      actor_id: ctx.actor.id,
      actor_type: ctx.actor.type,
      action: 'FORM_ASSIST_CREATE',
    });
    if (!allowed) throw new Cmp010Error('SF-TEN-002', { details: [{ code: 'AUTHZ_DENIED' }] });

    const existing = await this.deps.repo.findByIdempotency(ctx.tenant_id, cmd.idempotency_key);
    if (existing) return toView(existing, assistiveEnvelope('CMP-010'));

    const now = this.clock().toISOString();
    const row = await this.deps.repo.insert({
      tenant_id: ctx.tenant_id,
      session_id: randomUUID(),
      cell_id: ctx.cell_id,
      idempotency_key: cmd.idempotency_key,
      correlation_id: ctx.correlation_id,
      form_version_ref: cmd.form_version_ref,
      field_code: cmd.field_code,
      actor_id: ctx.actor.id,
      actor_type: ctx.actor.type,
      created_at: now,
    });
    return toView(row, assistiveEnvelope('CMP-010'));
  }

  async getSession(ctx: TenantContext, sessionId: string): Promise<AssistSessionView> {
    const allowed = await this.deps.authz.authorize({
      tenant_id: ctx.tenant_id,
      actor_id: ctx.actor.id,
      actor_type: ctx.actor.type,
      action: 'FORM_ASSIST_READ',
    });
    if (!allowed) throw new Cmp010Error('SF-TEN-002', { details: [{ code: 'AUTHZ_DENIED' }] });

    const row = await this.deps.repo.findById(ctx.tenant_id, sessionId);
    if (!row) throw new Cmp010Error('SF-SYS-002');
    return toView(row, assistiveEnvelope('CMP-010'));
  }

  async invoke(ctx: TenantContext, cmd: InvokeCommand): Promise<AssistSessionView> {
    const kind = parseAssistKind(cmd.assist_kind);
    for (const code of cmd.allowed_suggestion_codes ?? []) {
      assertFieldCode(code);
    }

    const allowed = await this.deps.authz.authorize({
      tenant_id: ctx.tenant_id,
      actor_id: ctx.actor.id,
      actor_type: ctx.actor.type,
      action: 'FORM_ASSIST_INVOKE',
    });
    if (!allowed) throw new Cmp010Error('SF-TEN-002', { details: [{ code: 'AUTHZ_DENIED' }] });

    const row = await this.deps.repo.findById(ctx.tenant_id, cmd.session_id);
    if (!row) throw new Cmp010Error('SF-SYS-002');

    const controller = new AbortController();
    const result = await this.deps.gateway.invoke(
      toGatewayCtx(ctx),
      {
        policy_id: 'cmp010.form-assist.v1',
        policy_version: 1,
        purpose: purposeFor(kind),
        data_classification: 'PERSONAL',
        caller_component: 'CMP-010',
        variables: {
          form_version_ref: row.form_version_ref,
          field_code: row.field_code,
          assist_kind: kind,
          locale: cmd.locale ?? 'en-IN',
          allowed_suggestion_codes: (cmd.allowed_suggestion_codes ?? []).join(','),
        },
        sources: [],
      },
      controller.signal,
    );

    const now = this.clock().toISOString();

    if (!result.ok) {
      const status = result.kind === 'UNSAFE' ? 'BLOCKED' : 'FAILED';
      await this.deps.repo.applyInvoke(ctx.tenant_id, row.session_id, {
        assist_kind: kind,
        status,
        gateway_request_id: null,
        prompt_hash: null,
        model_provider_id: null,
        model_id: null,
        model_version: null,
        assistive_text: null,
        suggestion_code: null,
        failure_code: result.reason_code,
        updated_at: now,
      });
      throw new Cmp010Error('SF-AI-001', {
        statusCode: result.kind === 'UNSAFE' ? 422 : 503,
        details: [{ code: result.reason_code }],
      });
    }

    const suggestion =
      kind === 'SUGGEST_VALUE' ? (cmd.allowed_suggestion_codes?.[0] ?? null) : null;
    enforceAssistiveOutput(result.output_text, suggestion ?? undefined);

    const updated = await this.deps.repo.applyInvoke(ctx.tenant_id, row.session_id, {
      assist_kind: kind,
      status: 'COMPLETED',
      gateway_request_id: result.request_id,
      prompt_hash: result.prompt_hash,
      model_provider_id: result.model.provider_id,
      model_id: result.model.model_id,
      model_version: result.model.model_version,
      assistive_text: result.output_text,
      suggestion_code: suggestion,
      failure_code: null,
      updated_at: now,
    });

    const view = toView(updated, assistiveEnvelope('CMP-010'));
    if (
      view.boundary.statutory_decision !== false ||
      view.boundary.authoritative_decision_by_this_component !== false ||
      view.boundary.advisory_only !== true
    ) {
      throw new Cmp010Error('SF-AI-001', {
        statusCode: 422,
        details: [{ code: 'BOUNDARY_INVARIANT_BROKEN' }],
      });
    }
    return view;
  }
}

function purposeFor(kind: AssistKind): string {
  switch (kind) {
    case 'EXPLAIN_FIELD':
      return 'FORM_FIELD_EXPLAIN';
    case 'SUGGEST_VALUE':
      return 'FORM_FIELD_SUGGEST';
    case 'FORM_HELP':
      return 'FORM_HELP';
  }
}
