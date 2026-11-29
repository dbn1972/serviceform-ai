import type { AssistiveDecisionEnvelope } from '@serviceform/ai-assistants';
import type { AssistKind, SessionStatus } from './kinds.js';

export interface AssistSessionRecord {
  tenant_id: string;
  session_id: string;
  cell_id: string;
  idempotency_key: string;
  correlation_id: string;
  form_version_ref: string;
  field_code: string;
  assist_kind: AssistKind | null;
  status: SessionStatus;
  gateway_request_id: string | null;
  prompt_hash: string | null;
  model_provider_id: string | null;
  model_id: string | null;
  model_version: string | null;
  /** Assistive explanation text after boundary check; never a statutory decision. */
  assistive_text: string | null;
  suggestion_code: string | null;
  failure_code: string | null;
  advisory_only: true;
  statutory_decision: false;
  authoritative_decision_by_this_component: false;
  invented_statutory_policy_forbidden: true;
  actor_id: string;
  actor_type: string;
  created_at: string;
  updated_at: string;
}

export interface AssistSessionView {
  contract_id: 'SF-CON-AI-FORM-ASSIST';
  contract_status: 'COMPONENT_LOCAL';
  session_id: string;
  form_version_ref: string;
  field_code: string;
  assist_kind: AssistKind | null;
  status: SessionStatus;
  assistive_text: string | null;
  suggestion_code: string | null;
  failure_code: string | null;
  provenance: {
    gateway_request_id: string | null;
    prompt_hash: string | null;
    model: { provider_id: string; model_id: string; model_version: string } | null;
  };
  boundary: AssistiveDecisionEnvelope;
}

export function toView(
  row: AssistSessionRecord,
  boundary: AssistiveDecisionEnvelope,
): AssistSessionView {
  const model =
    row.model_provider_id && row.model_id && row.model_version
      ? {
          provider_id: row.model_provider_id,
          model_id: row.model_id,
          model_version: row.model_version,
        }
      : null;
  return {
    contract_id: 'SF-CON-AI-FORM-ASSIST',
    contract_status: 'COMPONENT_LOCAL',
    session_id: row.session_id,
    form_version_ref: row.form_version_ref,
    field_code: row.field_code,
    assist_kind: row.assist_kind,
    status: row.status,
    assistive_text: row.assistive_text,
    suggestion_code: row.suggestion_code,
    failure_code: row.failure_code,
    provenance: {
      gateway_request_id: row.gateway_request_id,
      prompt_hash: row.prompt_hash,
      model,
    },
    boundary,
  };
}
