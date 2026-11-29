import { describe, expect, it } from 'vitest';
import { SimulatedAiGateway } from '@serviceform/ai-assistants';
import { SimulatedAllowAllAuthz, DenyAllAuthz } from '../../src/authz.js';
import type { TenantContext } from '../../src/context.js';
import { Cmp010Error } from '../../src/errors.js';
import { MemoryAssistSessionRepository } from '../../src/repo/memory.js';
import { FormAssistantService } from '../../src/service/form-assistant.js';

const tenant: TenantContext = {
  tenant_id: '11111111-1111-4111-8111-111111111111',
  cell_id: 'cell-lab-01',
  correlation_id: '33333333-3333-4333-8333-333333333333',
  trace_id: 'trace-m12',
  actor: { id: '22222222-2222-4222-8222-222222222222', type: 'CITIZEN' },
  roles: ['citizen'],
  jurisdiction_ids: [],
  auth_assurance: 'OTP',
};

function build(gateway = new SimulatedAiGateway()) {
  return new FormAssistantService({
    repo: new MemoryAssistSessionRepository(),
    authz: new SimulatedAllowAllAuthz(),
    gateway,
  });
}

describe('FormAssistantService', () => {
  it('creates and invokes an assistive EXPLAIN_FIELD session', async () => {
    const svc = build(
      new SimulatedAiGateway({
        reply: 'Enter the address where you currently reside.',
      }),
    );
    const created = await svc.createSession(tenant, {
      form_version_ref: 'form.residence.v3',
      field_code: 'RESIDENCE_ADDRESS',
      idempotency_key: 'idem-form-assist-001',
    });
    expect(created.status).toBe('CREATED');
    expect(created.boundary.advisory_only).toBe(true);
    expect(created.boundary.statutory_decision).toBe(false);
    expect(created.boundary.integration_contract).toBe('INT-012');

    const invoked = await svc.invoke(tenant, {
      session_id: created.session_id,
      assist_kind: 'EXPLAIN_FIELD',
    });
    expect(invoked.status).toBe('COMPLETED');
    expect(invoked.assistive_text).toMatch(/reside/i);
    expect(invoked.boundary.authoritative_decision_by_this_component).toBe(false);
    expect(invoked.provenance.prompt_hash).toMatch(/^sha256:/);
  });

  it('is idempotent on create', async () => {
    const svc = build();
    const a = await svc.createSession(tenant, {
      form_version_ref: 'form.residence.v3',
      field_code: 'FULL_NAME',
      idempotency_key: 'idem-form-assist-002',
    });
    const b = await svc.createSession(tenant, {
      form_version_ref: 'form.residence.v3',
      field_code: 'FULL_NAME',
      idempotency_key: 'idem-form-assist-002',
    });
    expect(a.session_id).toBe(b.session_id);
  });

  it('fail-closed authz denies create', async () => {
    const svc = new FormAssistantService({
      repo: new MemoryAssistSessionRepository(),
      authz: new DenyAllAuthz(),
      gateway: new SimulatedAiGateway(),
    });
    await expect(
      svc.createSession(tenant, {
        form_version_ref: 'form.residence.v3',
        field_code: 'FULL_NAME',
        idempotency_key: 'idem-form-assist-003',
      }),
    ).rejects.toMatchObject({ code: 'SF-TEN-002' });
  });

  it('blocks unsafe statutory gateway output', async () => {
    const svc = build(new SimulatedAiGateway({ reply: 'The application is approved' }));
    const created = await svc.createSession(tenant, {
      form_version_ref: 'form.residence.v3',
      field_code: 'RESIDENCE_ADDRESS',
      idempotency_key: 'idem-form-assist-004',
    });
    await expect(
      svc.invoke(tenant, { session_id: created.session_id, assist_kind: 'FORM_HELP' }),
    ).rejects.toBeInstanceOf(Cmp010Error);

    const after = await svc.getSession(tenant, created.session_id);
    expect(after.status).toBe('BLOCKED');
    expect(after.failure_code).toBe('STATUTORY_DECISION_OUTPUT');
  });
});
