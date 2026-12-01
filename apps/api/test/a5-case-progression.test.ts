import type { RequestContext } from '@serviceform/contracts';
import { describe, expect, it, vi } from 'vitest';
import {
  CASE_PROGRESSION_ACTOR_ID,
  CASE_PROGRESSION_ROLE,
  LabCaseProgression,
  progressionPlan,
  type CaseProgressionCases,
} from '../src/platform/case-progression.js';
import { LabQueueSummaryPort, type LabOpsSample } from '../src/platform/m08-ops.js';

const TENANT = '0d15ba00-0001-4000-8000-0d15ba0000d1';
const APP = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
const ZERO_FEE_BINDING = '0d15ba00-0002-4000-8000-0d15ba000002';
const PAID_BINDING = '0d15bae4-0002-4000-8000-0d15bae40002';

const systemCtx = (tenantId: string): RequestContext => ({
  tenant_id: tenantId,
  cell_id: 'cell-lab-1',
  actor: { type: 'SYSTEM', id: CASE_PROGRESSION_ACTOR_ID },
  roles: [CASE_PROGRESSION_ROLE],
  jurisdiction_ids: [],
  auth_assurance: 'WORKLOAD_IDENTITY',
  correlation_id: 'c0c0c0c0-c0c0-40c0-80c0-c0c0c0c0c0c0',
  trace_id: 'c0c0c0c0c0c040c080c0c0c0c0c0c0c0',
});

const NEXT: Record<string, string> = {
  MARK_RECEIVED: 'RECEIVED',
  ENTER_SCRUTINY: 'UNDER_SCRUTINY',
  CLOSE: 'CLOSED',
};

/** In-memory CMP-015 stand-in enforcing expected_state / expected_version like the real command. */
function fakeCases(initial: { state: string; version: number; binding: string }) {
  let state = initial.state;
  let version = initial.version;
  const executed: { command: string; key: unknown; expected_version: number; ctx: unknown }[] = [];
  const view = () => ({
    application: {
      application_id: APP,
      state,
      aggregate_version: version,
      pins: { tenant_service_binding_id: initial.binding },
    },
  });
  const cases: CaseProgressionCases = {
    getApplication: vi.fn(async () => ({ status: 200, body: view() })),
    executeCommand: vi.fn(async (ctx, _id, body, key) => {
      const b = body as { command: string; expected_state: string; expected_version: number };
      if (b.expected_state !== state || b.expected_version !== version) {
        return { status: 409, body: { error_code: 'SF-APP-001' } };
      }
      state = NEXT[b.command] as string;
      version += 1;
      executed.push({ command: b.command, key, expected_version: b.expected_version, ctx });
      return { status: 200, body: view() };
    }),
  };
  return { cases, executed, current: () => ({ state, version }) };
}

const progression = (
  cases: CaseProgressionCases,
  warn: (d: Record<string, unknown>, m: string) => void = () => undefined,
) =>
  new LabCaseProgression({
    cases,
    systemCtx,
    feeRequired: (id) => id === PAID_BINDING,
    logger: { warn },
  });

describe('A5 progressionPlan', () => {
  it('plans receive + scrutiny for zero-fee SUBMIT only', () => {
    expect(progressionPlan('SUBMIT', { feeRequired: false })).toEqual({
      from: 'SUBMITTED',
      steps: [
        { command: 'MARK_RECEIVED', from: 'SUBMITTED' },
        { command: 'ENTER_SCRUTINY', from: 'RECEIVED' },
      ],
    });
    expect(progressionPlan('SUBMIT', { feeRequired: true })).toBeNull();
  });

  it('plans CLOSE after RECORD_REJECTED and RECORD_ISSUED, nothing for other commands', () => {
    expect(progressionPlan('RECORD_REJECTED', { feeRequired: false })?.steps).toEqual([
      { command: 'CLOSE', from: 'REJECTED' },
    ]);
    expect(progressionPlan('RECORD_ISSUED', { feeRequired: true })?.steps).toEqual([
      { command: 'CLOSE', from: 'ISSUED' },
    ]);
    for (const c of ['RECORD_APPROVED', 'MARK_RECEIVED', 'ENTER_PAYMENT_PENDING', null]) {
      expect(progressionPlan(c, { feeRequired: false })).toBeNull();
    }
  });
});

describe('A5 LabCaseProgression (submit chaining)', () => {
  it('chains MARK_RECEIVED then ENTER_SCRUTINY after a zero-fee SUBMIT, as the SYSTEM workload', async () => {
    const fake = fakeCases({ state: 'SUBMITTED', version: 3, binding: ZERO_FEE_BINDING });
    const out = await progression(fake.cases).afterCommand(TENANT, APP, 'SUBMIT');
    expect(out.executed).toEqual(['MARK_RECEIVED', 'ENTER_SCRUTINY']);
    expect(fake.current()).toEqual({ state: 'UNDER_SCRUTINY', version: 5 });
    expect(fake.executed.map((e) => e.expected_version)).toEqual([3, 4]);
    expect(fake.executed.map((e) => e.key)).toEqual([
      `lab-progress:${APP}:MARK_RECEIVED:v3`,
      `lab-progress:${APP}:ENTER_SCRUTINY:v4`,
    ]);
    for (const e of fake.executed) {
      expect(e.ctx).toMatchObject({
        tenant_id: TENANT,
        actor: { type: 'SYSTEM', id: CASE_PROGRESSION_ACTOR_ID },
        roles: [CASE_PROGRESSION_ROLE],
      });
    }
  });

  it('leaves the fee > 0 payment path alone (no MARK_RECEIVED before payment)', async () => {
    const fake = fakeCases({ state: 'SUBMITTED', version: 3, binding: PAID_BINDING });
    const out = await progression(fake.cases).afterCommand(TENANT, APP, 'SUBMIT');
    expect(out.executed).toEqual([]);
    expect(fake.cases.executeCommand).not.toHaveBeenCalled();
    expect(fake.current().state).toBe('SUBMITTED');
  });

  it('does nothing when the case is not in the planned state (replay / already received)', async () => {
    const fake = fakeCases({ state: 'UNDER_SCRUTINY', version: 5, binding: ZERO_FEE_BINDING });
    const out = await progression(fake.cases).afterCommand(TENANT, APP, 'SUBMIT');
    expect(out.executed).toEqual([]);
    expect(fake.cases.executeCommand).not.toHaveBeenCalled();
  });

  it('stops at the first refused step and never throws', async () => {
    const fake = fakeCases({ state: 'SUBMITTED', version: 3, binding: ZERO_FEE_BINDING });
    (fake.cases.executeCommand as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      status: 403,
      body: { error_code: 'SF-AUTH-002' },
    });
    const warn = vi.fn();
    const out = await progression(fake.cases, warn).afterCommand(TENANT, APP, 'SUBMIT');
    expect(out.executed).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ command: 'MARK_RECEIVED', status: 403 }),
      'case progression step refused',
    );
  });

  it('swallows transport errors from CMP-015', async () => {
    const cases: CaseProgressionCases = {
      getApplication: vi.fn(async () => {
        throw new Error('db down');
      }),
      executeCommand: vi.fn(),
    };
    const warn = vi.fn();
    await expect(progression(cases, warn).afterCommand(TENANT, APP, 'SUBMIT')).resolves.toEqual({
      executed: [],
    });
    expect(warn).toHaveBeenCalled();
  });
});

describe('A5 LabCaseProgression (CLOSE after decision/issue)', () => {
  it('closes a REJECTED case', async () => {
    const fake = fakeCases({ state: 'REJECTED', version: 9, binding: ZERO_FEE_BINDING });
    const out = await progression(fake.cases).afterCommand(TENANT, APP, 'RECORD_REJECTED');
    expect(out.executed).toEqual(['CLOSE']);
    expect(fake.current().state).toBe('CLOSED');
  });

  it('closes an ISSUED case even when the service carries a fee', async () => {
    const fake = fakeCases({ state: 'ISSUED', version: 12, binding: PAID_BINDING });
    const out = await progression(fake.cases).afterCommand(TENANT, APP, 'RECORD_ISSUED');
    expect(out.executed).toEqual(['CLOSE']);
  });

  it('does not close a case that has moved on (e.g. SIGNING_PENDING)', async () => {
    const fake = fakeCases({ state: 'SIGNING_PENDING', version: 11, binding: PAID_BINDING });
    const out = await progression(fake.cases).afterCommand(TENANT, APP, 'RECORD_ISSUED');
    expect(out.executed).toEqual([]);
  });
});

describe('A5 QUEUE_SUMMARY live open-task counts', () => {
  const sample: LabOpsSample = {
    status: 'OK',
    metrics: [
      { metric_code: 'OPEN_TASKS', value: 6, dimensions: { desk: 'SCRUTINY' } },
      { metric_code: 'OPEN_TASKS', value: 2, dimensions: { desk: 'APPROVING' } },
      { metric_code: 'OTHER', value: 1 },
    ],
  };
  const clock = () => new Date('2026-12-01T10:00:00.000Z');
  const openTasks = (summary: { metrics: readonly { metric_code: string; value: number }[] }) =>
    summary.metrics.filter((m) => m.metric_code === 'OPEN_TASKS').map((m) => m.value);

  it('replaces fixture OPEN_TASKS rows with the live provider and keeps other metrics', async () => {
    const port = new LabQueueSummaryPort(sample, [], clock, async () => [
      { desk: 'SCRUTINY', value: 1 },
      { desk: 'APPROVING', value: 0 },
    ]);
    const summary = await port.fetchSummary();
    expect(openTasks(summary)).toEqual([1, 0]);
    expect(summary.metrics.some((m) => m.metric_code === 'OTHER')).toBe(true);
  });

  it('falls back to the fixture when the provider fails or answers nothing usable', async () => {
    for (const provider of [
      async () => {
        throw new Error('cmp-017 down');
      },
      async () => [],
      async () => [{ desk: 'bad desk!', value: 3 }],
    ]) {
      const port = new LabQueueSummaryPort(sample, [], clock, provider);
      expect(openTasks(await port.fetchSummary())).toEqual([6, 2]);
    }
  });

  it('uses the fixture when no provider is bound', async () => {
    const port = new LabQueueSummaryPort(sample, [], clock);
    expect(openTasks(await port.fetchSummary())).toEqual([6, 2]);
  });
});
