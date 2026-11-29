import { describe, expect, it } from 'vitest';
import {
  AssistiveBoundaryError,
  assertAssistiveCode,
  assertAssistiveText,
  assertsBindingDecisionText,
  assistiveEnvelope,
  namesBindingOutcome,
} from '../../src/decision-boundary.js';
import { M12_AGENT_COMPONENTS, isM12AgentComponent } from '../../src/catalog.js';
import { SimulatedAiGateway } from '../../src/simulated-gateway.js';
import type { RequestContext } from '@serviceform/contracts';

const ctx: RequestContext = {
  tenant_id: '11111111-1111-4111-8111-111111111111',
  cell_id: 'cell-lab-01',
  actor: { type: 'CITIZEN', id: '22222222-2222-4222-8222-222222222222' },
  roles: ['citizen'],
  jurisdiction_ids: [],
  auth_assurance: 'OTP',
  correlation_id: '33333333-3333-4333-8333-333333333333',
  trace_id: 'trace-m12',
};

describe('INT-012 decision boundary', () => {
  it('assistive envelope is always non-authoritative', () => {
    const env = assistiveEnvelope('CMP-010');
    expect(env.advisory_only).toBe(true);
    expect(env.statutory_decision).toBe(false);
    expect(env.authoritative_decision_by_this_component).toBe(false);
    expect(env.human_or_deterministic_boundary).toBe('REQUIRED');
    expect(env.integration_contract).toBe('INT-012');
  });

  it('refuses statutory outcome codes', () => {
    for (const code of ['APPROVE', 'REJECT', 'ELIGIBLE', 'PENALTY', 'ENTITLEMENT']) {
      expect(namesBindingOutcome(code)).toBe(true);
      expect(() => assertAssistiveCode(code)).toThrow(AssistiveBoundaryError);
    }
    expect(namesBindingOutcome('FIELD_HINT')).toBe(false);
    expect(() => assertAssistiveCode('FIELD_HINT')).not.toThrow();
  });

  it('refuses binding decision phrases', () => {
    expect(assertsBindingDecisionText('The application is approved')).toBe(true);
    expect(assertsBindingDecisionText('You are eligible for this service')).toBe(true);
    expect(() => assertAssistiveText('hereby approve this claim')).toThrow(AssistiveBoundaryError);
    expect(assertsBindingDecisionText('This field means your current address')).toBe(false);
  });

  it('catalog covers every M12 agent CMP', () => {
    expect(M12_AGENT_COMPONENTS).toEqual([
      'CMP-010',
      'CMP-040',
      'CMP-041',
      'CMP-042',
      'CMP-043',
      'CMP-044',
    ]);
    expect(isM12AgentComponent('CMP-010')).toBe(true);
    expect(isM12AgentComponent('CMP-039')).toBe(false);
  });

  it('simulated gateway returns advisory-only success', async () => {
    const gw = new SimulatedAiGateway({ reply: 'Explain the residence address field.' });
    const result = await gw.invoke(
      ctx,
      {
        policy_id: 'form-assist.v1',
        policy_version: 1,
        purpose: 'FORM_FIELD_HELP',
        data_classification: 'PERSONAL',
        caller_component: 'CMP-010',
        variables: { field_code: 'RESIDENCE_ADDRESS' },
        sources: [],
      },
      new AbortController().signal,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.advisory_only).toBe(true);
      expect(result.statutory_decision).toBe(false);
    }
  });

  it('simulated gateway blocks statutory draft reply', async () => {
    const gw = new SimulatedAiGateway({ reply: 'The application is approved' });
    const result = await gw.invoke(
      ctx,
      {
        policy_id: 'form-assist.v1',
        policy_version: 1,
        purpose: 'FORM_FIELD_HELP',
        data_classification: 'PERSONAL',
        caller_component: 'CMP-010',
        variables: {},
        sources: [],
      },
      new AbortController().signal,
    );
    expect(result).toEqual({
      ok: false,
      kind: 'UNSAFE',
      reason_code: 'STATUTORY_DECISION_OUTPUT',
    });
  });
});
