import { Cmp010Error } from '../errors.js';
import type { AssistSessionRecord } from '../domain/model.js';
import type {
  AssistSessionRepository,
  CreateSessionInput,
  InvokePatch,
} from './types.js';

export class MemoryAssistSessionRepository implements AssistSessionRepository {
  private readonly byId = new Map<string, AssistSessionRecord>();
  private readonly byIdem = new Map<string, string>();

  private key(tenant_id: string, session_id: string): string {
    return `${tenant_id}:${session_id}`;
  }

  async findByIdempotency(tenant_id: string, key: string): Promise<AssistSessionRecord | null> {
    const id = this.byIdem.get(`${tenant_id}:${key}`);
    if (!id) return null;
    return this.byId.get(this.key(tenant_id, id)) ?? null;
  }

  async findById(tenant_id: string, session_id: string): Promise<AssistSessionRecord | null> {
    return this.byId.get(this.key(tenant_id, session_id)) ?? null;
  }

  async insert(input: CreateSessionInput): Promise<AssistSessionRecord> {
    const idemKey = `${input.tenant_id}:${input.idempotency_key}`;
    if (this.byIdem.has(idemKey)) {
      throw new Cmp010Error('SF-APP-002');
    }
    const row: AssistSessionRecord = {
      tenant_id: input.tenant_id,
      session_id: input.session_id,
      cell_id: input.cell_id,
      idempotency_key: input.idempotency_key,
      correlation_id: input.correlation_id,
      form_version_ref: input.form_version_ref,
      field_code: input.field_code,
      assist_kind: null,
      status: 'CREATED',
      gateway_request_id: null,
      prompt_hash: null,
      model_provider_id: null,
      model_id: null,
      model_version: null,
      assistive_text: null,
      suggestion_code: null,
      failure_code: null,
      advisory_only: true,
      statutory_decision: false,
      authoritative_decision_by_this_component: false,
      invented_statutory_policy_forbidden: true,
      actor_id: input.actor_id,
      actor_type: input.actor_type,
      created_at: input.created_at,
      updated_at: input.created_at,
    };
    this.byId.set(this.key(input.tenant_id, input.session_id), row);
    this.byIdem.set(idemKey, input.session_id);
    return row;
  }

  async applyInvoke(
    tenant_id: string,
    session_id: string,
    patch: InvokePatch,
  ): Promise<AssistSessionRecord> {
    const existing = this.byId.get(this.key(tenant_id, session_id));
    if (!existing) throw new Cmp010Error('SF-SYS-002');
    if (existing.tenant_id !== tenant_id) throw new Cmp010Error('SF-TEN-002');
    const next: AssistSessionRecord = {
      ...existing,
      assist_kind: patch.assist_kind,
      status: patch.status,
      gateway_request_id: patch.gateway_request_id,
      prompt_hash: patch.prompt_hash,
      model_provider_id: patch.model_provider_id,
      model_id: patch.model_id,
      model_version: patch.model_version,
      assistive_text: patch.assistive_text,
      suggestion_code: patch.suggestion_code,
      failure_code: patch.failure_code,
      updated_at: patch.updated_at,
      advisory_only: true,
      statutory_decision: false,
      authoritative_decision_by_this_component: false,
      invented_statutory_policy_forbidden: true,
    };
    this.byId.set(this.key(tenant_id, session_id), next);
    return next;
  }
}
