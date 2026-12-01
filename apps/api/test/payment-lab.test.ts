import type { RequestContext } from '@serviceform/contracts';
import { describe, expect, it, vi } from 'vitest';
import type { AuthzDecisionInput, AuthzDecisionOutput } from '@serviceform/contracts';
import {
  CASE_PROGRESSION_ACTOR_ID,
  CASE_PROGRESSION_ROLE,
} from '../src/platform/case-progression.js';
import {
  LAB_FEE_DEFAULTS,
  LAB_FEE_IND_EDU_004,
  LabFeePolicyPort,
  LabPaymentConnectorBindingPort,
  LabPaymentWorkflowSignalPort,
  parseFeeCatalogue,
  paymentOwnerEnrichingAuthorizer,
  requiresLabPayment,
} from '../src/platform/payment.js';

describe('SAMPLE_LAB DUMMY fee catalogue / SIM payment compose helpers (SF-56)', () => {
  it('parses fee-catalogue with IND-EDU-004 SAMPLE_LAB DUMMY ₹9.99 overlay', () => {
    const catalogue = parseFeeCatalogue({
      ...LAB_FEE_DEFAULTS,
      policies: LAB_FEE_DEFAULTS.policies,
    });
    expect(catalogue.policy_kind).toBe('SAMPLE_LAB_DUMMY');
    expect(catalogue.connector.mode).toBe('SIMULATED');
    expect(catalogue.test_run_id).toBe('sample-lab-payment');
    const edu = catalogue.policies.find((p) => p.catalogue_id === 'IND-EDU-004');
    expect(edu?.amount_minor).toBe(999);
    expect(edu?.amount_display).toMatch(/SAMPLE_LAB DUMMY/);
    expect(edu?.fee_policy_version_id).toBe('0d15bae4-0015-4000-8000-0d15bae40015');
  });

  it('requiresLabPayment is true for IND-EDU-004 and false for Residence', () => {
    expect(requiresLabPayment('IND-EDU-004')).toBe(true);
    expect(requiresLabPayment('IND-SOC-002')).toBe(false);
  });

  it('LabFeePolicyPort returns PUBLISHED FIXED_AMOUNT policy for pinned version', async () => {
    const port = new LabFeePolicyPort(LAB_FEE_DEFAULTS);
    const row = LAB_FEE_IND_EDU_004;
    const policy = await port.getPublishedVersion(
      { tenant_id: row.tenant_id },
      row.fee_policy_version_id,
    );
    expect(policy?.publication_status).toBe('PUBLISHED');
    expect(policy?.lines[0]?.basis).toBe('FIXED_AMOUNT');
    expect(policy?.lines[0]?.amount_minor).toBe(999);
    expect(
      await port.getPublishedVersion(
        { tenant_id: row.tenant_id },
        '00000000-0000-4000-8000-000000000000',
      ),
    ).toBeNull();
  });

  it('LabPaymentConnectorBindingPort is SIMULATED PAYMENT only', async () => {
    const port = new LabPaymentConnectorBindingPort(
      LAB_FEE_DEFAULTS,
      LAB_FEE_IND_EDU_004.tenant_id,
      'LOCAL',
    );
    const binding = await port.resolveDefault(LAB_FEE_IND_EDU_004.tenant_id, 'PAYMENT');
    expect(binding?.['mode']).toBe('SIMULATED');
    expect(binding?.['connector_type']).toBe('PAYMENT');
    expect(binding?.['secret_ref']).toBeNull();
  });

  it('fallbacks to LAB_FEE_DEFAULTS when catalogue JSON is invalid', () => {
    const catalogue = parseFeeCatalogue(null);
    expect(catalogue.policies[0]?.catalogue_id).toBe('IND-EDU-004');
    expect(catalogue.connector.mode).toBe('SIMULATED');
  });

  it('paymentOwnerEnrichingAuthorizer injects citizen self as FeeQuote/PaymentIntent owner_id', async () => {
    const seen: AuthzDecisionInput[] = [];
    const allow: AuthzDecisionOutput = {
      allow: true,
      reason_code: 'TEST',
      policy_revision: 'test',
      decision_id: '00000000-0000-4000-8000-000000000001',
    };
    const pdp = paymentOwnerEnrichingAuthorizer({
      decide: async (input) => {
        seen.push(input);
        return allow;
      },
    });
    const citizen = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const base = {
      subject: {
        user_id: citizen,
        actor_type: 'CITIZEN' as const,
        tenant_id: LAB_FEE_IND_EDU_004.tenant_id,
        roles: [] as string[],
        jurisdiction_ids: [] as string[],
        assurance: 'OTP',
      },
      environment: { trace_id: 't' },
    };

    await pdp.decide({
      ...base,
      action: 'FEE_QUOTE_CREATE',
      resource: {
        resource_type: 'FeeQuote',
        tenant_id: LAB_FEE_IND_EDU_004.tenant_id,
        classification: 'TENANT_SCOPED',
      },
    } as AuthzDecisionInput);
    expect(seen[0]?.resource.owner_id).toBe(citizen);

    await pdp.decide({
      ...base,
      action: 'PAYMENT_INTENT_CREATE',
      resource: {
        resource_type: 'PaymentIntent',
        tenant_id: LAB_FEE_IND_EDU_004.tenant_id,
        classification: 'TENANT_SCOPED',
      },
    } as AuthzDecisionInput);
    expect(seen[1]?.resource.owner_id).toBe(citizen);

    // Officers / SYSTEM: no injection
    await pdp.decide({
      subject: {
        user_id: LAB_FEE_DEFAULTS.workload.payment_actor_id,
        actor_type: 'SYSTEM',
        tenant_id: LAB_FEE_IND_EDU_004.tenant_id,
        roles: ['SAMPLE_LAB_PAYMENT_WORKLOAD'],
        jurisdiction_ids: [],
        assurance: 'WORKLOAD_IDENTITY',
      },
      action: 'FEE_QUOTE_READ',
      resource: {
        resource_type: 'FeeQuote',
        tenant_id: LAB_FEE_IND_EDU_004.tenant_id,
        classification: 'TENANT_SCOPED',
      },
      environment: { trace_id: 't' },
    } as AuthzDecisionInput);
    expect(seen[2]?.resource.owner_id).toBeUndefined();
  });
});

describe('LabPaymentWorkflowSignalPort (IND-EDU-004 fee path)', () => {
  const TENANT = LAB_FEE_IND_EDU_004.tenant_id;
  const APP = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
  const INTENT = 'p1p1p1p1-p1p1-4p1p-8p1p-p1p1p1p1p1p1';
  const paymentCtx = (): RequestContext => ({
    tenant_id: TENANT,
    cell_id: 'cell-lab-1',
    actor: { type: 'SYSTEM', id: LAB_FEE_DEFAULTS.workload.payment_actor_id },
    roles: ['SAMPLE_LAB_PAYMENT_WORKLOAD'],
    jurisdiction_ids: [],
    auth_assurance: 'WORKLOAD_IDENTITY',
    correlation_id: 'c0c0c0c0-c0c0-40c0-80c0-c0c0c0c0c0c0',
    trace_id: 'c0c0c0c0c0c040c080c0c0c0c0c0c0c0',
  });
  const progressionCtx = (): RequestContext => ({
    tenant_id: TENANT,
    cell_id: 'cell-lab-1',
    actor: { type: 'SYSTEM', id: CASE_PROGRESSION_ACTOR_ID },
    roles: [CASE_PROGRESSION_ROLE],
    jurisdiction_ids: [],
    auth_assurance: 'WORKLOAD_IDENTITY',
    correlation_id: 'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
    trace_id: 'd1d1d1d1d1d141d181d1d1d1d1d1d1d1',
  });

  it('MARK_RECEIVED as payment workload, ENTER_SCRUTINY as case-progression', async () => {
    const executeCommand = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        body: {
          application: {
            application_id: APP,
            state: 'RECEIVED',
            aggregate_version: 5,
          },
        },
      })
      .mockResolvedValueOnce({
        status: 200,
        body: {
          application: {
            application_id: APP,
            state: 'UNDER_SCRUTINY',
            aggregate_version: 6,
          },
        },
      });
    const cases = {
      getApplication: vi.fn(async () => ({
        status: 200,
        body: {
          application: {
            application_id: APP,
            state: 'PAYMENT_PENDING',
            aggregate_version: 4,
          },
        },
      })),
      executeCommand,
      listTransitions: vi.fn(),
    };
    const port = new LabPaymentWorkflowSignalPort(cases, paymentCtx, progressionCtx);
    await port.signalPaymentVerified({
      tenantId: TENANT,
      paymentIntentId: INTENT,
      applicationId: APP,
      correlationId: 'c0c0c0c0-c0c0-40c0-80c0-c0c0c0c0c0c0',
    });
    expect(executeCommand).toHaveBeenCalledTimes(2);
    expect(executeCommand.mock.calls[0]?.[0]).toMatchObject({
      actor: { id: LAB_FEE_DEFAULTS.workload.payment_actor_id },
      roles: ['SAMPLE_LAB_PAYMENT_WORKLOAD'],
    });
    expect(executeCommand.mock.calls[0]?.[2]).toMatchObject({
      command: 'MARK_RECEIVED',
      expected_state: 'PAYMENT_PENDING',
      expected_version: 4,
    });
    expect(executeCommand.mock.calls[0]?.[3]).toBe(`lab-pay-received:${INTENT}`);
    expect(executeCommand.mock.calls[1]?.[0]).toMatchObject({
      actor: { type: 'SYSTEM', id: CASE_PROGRESSION_ACTOR_ID },
      roles: [CASE_PROGRESSION_ROLE],
    });
    expect(executeCommand.mock.calls[1]?.[2]).toMatchObject({
      command: 'ENTER_SCRUTINY',
      expected_state: 'RECEIVED',
      expected_version: 5,
    });
    expect(executeCommand.mock.calls[1]?.[3]).toBe(`lab-pay-scrutiny:${INTENT}`);
  });

  it('does not ENTER_SCRUTINY when MARK_RECEIVED is refused', async () => {
    const executeCommand = vi.fn(async () => ({
      status: 409,
      body: { error_code: 'SF-APP-001' },
    }));
    const port = new LabPaymentWorkflowSignalPort(
      {
        getApplication: vi.fn(async () => ({
          status: 200,
          body: {
            application: {
              application_id: APP,
              state: 'PAYMENT_PENDING',
              aggregate_version: 4,
            },
          },
        })),
        executeCommand,
        listTransitions: vi.fn(),
      },
      paymentCtx,
      progressionCtx,
    );
    await port.signalPaymentVerified({
      tenantId: TENANT,
      paymentIntentId: INTENT,
      applicationId: APP,
      correlationId: 'c0c0c0c0-c0c0-40c0-80c0-c0c0c0c0c0c0',
    });
    expect(executeCommand).toHaveBeenCalledOnce();
  });
});
