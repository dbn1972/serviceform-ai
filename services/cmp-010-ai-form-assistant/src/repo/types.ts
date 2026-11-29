import type { AssistSessionRecord } from '../domain/model.js';
import type { AssistKind, SessionStatus } from '../domain/kinds.js';

export interface CreateSessionInput {
  tenant_id: string;
  session_id: string;
  cell_id: string;
  idempotency_key: string;
  correlation_id: string;
  form_version_ref: string;
  field_code: string;
  actor_id: string;
  actor_type: string;
  created_at: string;
}

export interface InvokePatch {
  assist_kind: AssistKind;
  status: SessionStatus;
  gateway_request_id: string | null;
  prompt_hash: string | null;
  model_provider_id: string | null;
  model_id: string | null;
  model_version: string | null;
  assistive_text: string | null;
  suggestion_code: string | null;
  failure_code: string | null;
  updated_at: string;
}

export interface AssistSessionRepository {
  findByIdempotency(tenant_id: string, key: string): Promise<AssistSessionRecord | null>;
  findById(tenant_id: string, session_id: string): Promise<AssistSessionRecord | null>;
  insert(row: CreateSessionInput): Promise<AssistSessionRecord>;
  applyInvoke(
    tenant_id: string,
    session_id: string,
    patch: InvokePatch,
  ): Promise<AssistSessionRecord>;
}
