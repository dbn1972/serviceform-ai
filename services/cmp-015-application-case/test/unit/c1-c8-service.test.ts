import { beforeEach, describe, expect, it } from 'vitest';
import type { CaseState, TransitionCommand } from '../../src/domain/model.js';
import { Cmp015Error } from '../../src/errors.js';
import { TOPIC_AUDIT } from '../../src/events.js';
import type { TenantRequestContext } from '../../src/domain/validate.js';
import {
  CITIZEN,
  ctx,
  harness,
  HUMAN,
  key,
  OFFICER,
  SERVICE_ID,
  SYSTEM,
  T1,
  TSB_T1,
  type Harness,
} from '../doubles/fixtures.js';
import { MemoryCaseStore } from '../doubles/memory-store.js';
import { ApplicationCaseService } from '../../src/service.js';
import { PLATFORM_DEFAULT_DUPLICATE_POLICY } from '../../src/domain/duplicate-policy.js';

const OFFICER_B = '0b0b0b0b-0b0b-40b0-80b0-0b0b0b0b0b0b';
const CITIZEN_B = 'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2';

const citizen = () => ctx(T1, 'CITIZEN', CITIZEN);
const citizenB = () => ctx(T1, 'CITIZEN', CITIZEN_B);
const officerA = () => ctx(T1, 'OFFICER', OFFICER);
const officerB = () => ctx(T1, 'OFFICER', OFFICER_B);
const system = () => ctx(T1, 'SYSTEM', SYSTEM);

let store: MemoryCaseStore;
let h: Harness;

beforeEach(() => {
  store = new MemoryCaseStore();
  h = harness(store, () => new Date('2026-10-05T10:00:00.000Z'));
});

async function expectError(p: Promise<unknown>, code: string, detailCode?: string) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(Cmp015Error);
  const e = err as Cmp015Error;
  expect(e.code).toBe(code);
  if (detailCode) expect(e.details?.map((d) => d.code)).toContain(detailCode);
  return e;
}

function stateOf(id: string): { state: CaseState; version: number } {
  const row = store.state.cases.get(id);
  if (!row) throw new Error('missing');
  return { state: row.state, version: row.aggregate_version };
}

async function run(
  service: ApplicationCaseService,
  c: TenantRequestContext,
  id: string,
  command: TransitionCommand,
  extra: Record<string, unknown> = {},
) {
  const s = stateOf(id);
  return service.executeCommand(
    c,
    id,
    { command, expected_state: s.state, expected_version: s.version, ...extra },
    key(command.toLowerCase().replace(/_/g, '-')),
  );
}

async function draftToDecisionPending(
  service: ApplicationCaseService,
  applicant = citizen(),
): Promise<string> {
  const created = await service.createDraft(
    applicant,
    { tenant_service_binding_id: TSB_T1 },
    key('draft'),
  );
  const id = (created.body as { application: { application_id: string } }).application
    .application_id;
  await run(service, applicant, id, 'MARK_READY_TO_SUBMIT');
  await run(service, applicant, id, 'SUBMIT');
  await run(service, system(), id, 'MARK_RECEIVED');
  await run(service, system(), id, 'ENTER_SCRUTINY');
  await run(service, officerA(), id, 'ENTER_DECISION_PENDING');
  return id;
}

describe('C1 four-eyes on CMP-015 decisions', () => {
  it('OVERRIDE mode refuses same-person approve without override_reason_code', async () => {
    const service = new ApplicationCaseService({
      store,
      authorizer: h.authorizer,
      bindings: h.bindings,
      servicePolicy: h.policy,
      workflow: h.workflow,
      config: {
        environment: 'CI',
        fourEyesMode: 'OVERRIDE',
        duplicatePolicy: PLATFORM_DEFAULT_DUPLICATE_POLICY,
      },
    });
    const id = await draftToDecisionPending(service);
    await expectError(
      run(service, officerA(), id, 'RECORD_APPROVED', { decision: HUMAN }),
      'SF-AUTH-002',
      'FOUR_EYES_OVERRIDE_REQUIRED',
    );
  });

  it('OVERRIDE mode allows same-person with logged override and audits OVERRIDE', async () => {
    const service = new ApplicationCaseService({
      store,
      authorizer: h.authorizer,
      bindings: h.bindings,
      servicePolicy: h.policy,
      workflow: h.workflow,
      config: {
        environment: 'CI',
        fourEyesMode: 'OVERRIDE',
        duplicatePolicy: PLATFORM_DEFAULT_DUPLICATE_POLICY,
      },
    });
    const id = await draftToDecisionPending(service);
    await run(service, officerA(), id, 'RECORD_APPROVED', {
      decision: HUMAN,
      override_reason_code: 'SOLE_ELIGIBLE_OFFICER',
    });
    expect(stateOf(id).state).toBe('APPROVED');
    const audit = store
      .outboxFor(T1, TOPIC_AUDIT)
      .map((o) => o.envelope.data as { action: string; action_class: string; reason?: string })
      .find((a) => a.action === 'APPLICATION_RECORD_APPROVED');
    expect(audit).toMatchObject({
      action_class: 'OVERRIDE',
      reason: 'SOLE_ELIGIBLE_OFFICER',
    });
  });

  it('different officer can approve without override', async () => {
    const service = new ApplicationCaseService({
      store,
      authorizer: h.authorizer,
      bindings: h.bindings,
      servicePolicy: h.policy,
      workflow: h.workflow,
      config: {
        environment: 'CI',
        fourEyesMode: 'OVERRIDE',
        duplicatePolicy: PLATFORM_DEFAULT_DUPLICATE_POLICY,
      },
    });
    const id = await draftToDecisionPending(service);
    await run(service, officerB(), id, 'RECORD_APPROVED', { decision: HUMAN });
    expect(stateOf(id).state).toBe('APPROVED');
  });
});

describe('C8 duplicate SUBMIT (server-side + tenant-negative)', () => {
  it('blocks a second in-progress submit for the same applicant+service', async () => {
    const first = await draftToDecisionPending(h.service);
    expect(store.state.cases.get(first)?.service_id).toBe(SERVICE_ID);

    const second = await h.service.createDraft(
      citizen(),
      { tenant_service_binding_id: TSB_T1 },
      key('draft2'),
    );
    const id2 = (second.body as { application: { application_id: string } }).application
      .application_id;
    await run(h.service, citizen(), id2, 'MARK_READY_TO_SUBMIT');
    await expectError(
      run(h.service, citizen(), id2, 'SUBMIT'),
      'SF-APP-002',
      'DUPLICATE_IN_PROGRESS_BLOCKED',
    );
  });

  it('tenant-negative: another citizen may still submit the same service', async () => {
    await draftToDecisionPending(h.service);
    const other = await h.service.createDraft(
      citizenB(),
      { tenant_service_binding_id: TSB_T1 },
      key('draft-other'),
    );
    const id = (other.body as { application: { application_id: string } }).application
      .application_id;
    await run(h.service, citizenB(), id, 'MARK_READY_TO_SUBMIT');
    const submitted = await run(h.service, citizenB(), id, 'SUBMIT');
    expect((submitted.body as { application: { state: string } }).application.state).toBe(
      'SUBMITTED',
    );
  });
});
