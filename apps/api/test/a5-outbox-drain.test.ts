import { describe, expect, it, vi } from 'vitest';
import {
  isProjectionRule,
  type SearchDocumentRow,
  type SearchStore,
  type SearchTx,
} from '@serviceform/cmp-035-search-indexing';
import {
  LAB_CASE_PROJECTION_RULE,
  createLabCaseSearchIndexer,
} from '../src/platform/case-search-index.js';
import {
  CASE_EVENTS_TOPIC,
  LabOutboxDrain,
  backoffMs,
  commandTransitionFromStateChanged,
  drainErrorCode,
  type OutboxConsumer,
  type SqlPoolLike,
  type StateChangedEnvelope,
} from '../src/platform/outbox-drain.js';
import {
  LabWorkflowBridge,
  nameUuid,
  type WorkflowContextLike,
  type WorkflowServiceLike,
} from '../src/platform/workflow.js';

/** Minimal in-memory sf_search double (CMP-035 contract: inbox idempotency + version ordering). */
class MemorySearchStore implements SearchStore {
  documents: SearchDocumentRow[] = [];
  inbox = new Set<string>();

  async withTx<T>(_session: unknown, fn: (tx: SearchTx) => Promise<T>): Promise<T> {
    const docs = this.documents;
    const inbox = this.inbox;
    const tx = {
      async recordInbox(group: string, eventId: string) {
        const key = `${group}:${eventId}`;
        if (inbox.has(key)) return false;
        inbox.add(key);
        return true;
      },
      async getDocumentBySource(cmp: string, record: string) {
        return docs.find((d) => d.source_cmp_id === cmp && d.source_record_id === record) ?? null;
      },
      async getDocument(id: string) {
        return docs.find((d) => d.document_id === id) ?? null;
      },
      async insertDocument(row: SearchDocumentRow) {
        docs.push({ ...row });
      },
      async updateDocument(u: {
        documentId: string;
        sourceVersion: number;
        facets: SearchDocumentRow['facets'];
        status: SearchDocumentRow['status'];
      }) {
        const row = docs.find((d) => d.document_id === u.documentId);
        if (!row) return false;
        Object.assign(row, {
          source_version: u.sourceVersion,
          facets: { ...u.facets },
          status: u.status,
          revision: row.revision + 1,
        });
        return true;
      },
      async queryDocuments() {
        return [];
      },
      async insertOutbox() {},
    };
    return fn(tx as unknown as SearchTx);
  }
}

const TENANT = '0d15ba00-0001-4000-8000-0d15ba0000d1';
const APP = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1';
const APP2 = 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2';
const WF_VERSION = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';
const CORR = 'c0c0c0c0-c0c0-40c0-80c0-c0c0c0c0c0c0';
const INDEXER = '00800800-0000-4000-8000-008008008008';

function uuidN(n: number): string {
  return `0e0e0e0e-0e0e-40e0-80e0-${String(n).padStart(12, '0')}`;
}

function stateChanged(
  n: number,
  overrides: Partial<StateChangedEnvelope> & { data?: Record<string, unknown> } = {},
  appId = APP,
): StateChangedEnvelope {
  const { data, ...rest } = overrides;
  return {
    event_id: uuidN(n),
    event_type: 'ApplicationStateChanged',
    schema_version: 1,
    tenant_id: TENANT,
    cell_id: 'cell-lab-1',
    aggregate_type: 'ApplicationCase',
    aggregate_id: appId,
    aggregate_version: n,
    occurred_at: '2026-12-01T10:00:00.000Z',
    correlation_id: CORR,
    actor: { type: 'SYSTEM', id: INDEXER },
    data: {
      application_id: appId,
      command: 'MARK_RECEIVED',
      from_state: 'SUBMITTED',
      to_state: 'RECEIVED',
      transition_key: 'SUBMITTED>RECEIVED',
      aggregate_version: n,
      authz_decision_id: 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
      authz_policy_revision: 'lab-1',
      tenant_service_binding_id: '0d15bae4-0002-4000-8000-0d15bae40002',
      workflow_version_id: WF_VERSION,
      ...data,
    },
    ...rest,
  };
}

interface Row {
  seq: string;
  event_id: string;
  partition_key: string;
  envelope: StateChangedEnvelope;
  attempts: number;
}

/** Records every statement; the claim statement returns the queued rows once. */
function fakePool(rows: Row[]) {
  const statements: { sql: string; params: unknown[] }[] = [];
  let claimed = false;
  const pool: SqlPoolLike = {
    async query(sql: string, params: unknown[] = []) {
      statements.push({ sql, params });
      if (sql.includes('WITH due AS')) {
        if (claimed) return { rows: [], rowCount: 0 };
        claimed = true;
        return { rows: rows as never[], rowCount: rows.length };
      }
      return { rows: [], rowCount: 1 };
    },
  };
  const updates = (fragment: string) =>
    statements.filter((s) => s.sql.includes(fragment)).map((s) => s.params);
  return { pool, statements, updates };
}

const row = (n: number, appId = APP, envelope = stateChanged(n, {}, appId)): Row => ({
  seq: String(n),
  event_id: envelope.event_id,
  partition_key: appId,
  envelope,
  attempts: 0,
});

describe('A5 commandTransitionFromStateChanged', () => {
  it('rebuilds a DOMAIN_COMMITTED SF-CON-COMMAND-TRANSITION record with a stable signal id', () => {
    const env = stateChanged(7);
    const mk = (id: string) => nameUuid(TENANT, `case-transition:${id}`);
    const a = commandTransitionFromStateChanged(env, mk);
    const b = commandTransitionFromStateChanged(env, mk);
    expect(a).toMatchObject({
      contract_id: 'SF-CON-COMMAND-TRANSITION',
      tenant_id: TENANT,
      application_id: APP,
      command_type: 'MARK_RECEIVED',
      expected_state: 'SUBMITTED',
      phase: 'DOMAIN_COMMITTED',
      domain_committed: true,
      temporal_advanced: false,
      open_domain_txn_has_temporal_network: false,
      pin_set: { workflow_version_id: WF_VERSION },
      idempotency_key: `${APP}:7`,
    });
    expect(a['command_id']).toBe(b['command_id']);
    expect(a['command_id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('fails closed when a required field is missing from the event', () => {
    const env = stateChanged(1, { data: { workflow_version_id: '' } });
    expect(() => commandTransitionFromStateChanged(env, (id) => id)).toThrow(/workflow_version_id/);
  });
});

describe('A5 LabOutboxDrain', () => {
  const baseOpts = { environment: 'LOCAL', graceMs: 0, maxAttempts: 3 } as const;

  it('delivers StateChanged to every consumer in order and marks the row PUBLISHED', async () => {
    const calls: string[] = [];
    const consumers: OutboxConsumer[] = [
      { name: 'CMP016', handle: async (e) => void calls.push(`016:${e.aggregate_version}`) },
      { name: 'CMP035', handle: async (e) => void calls.push(`035:${e.aggregate_version}`) },
    ];
    const { pool, updates } = fakePool([row(1), row(2)]);
    const drain = new LabOutboxDrain({ ...baseOpts, pool, consumers });
    const result = await drain.runOnce();
    expect(result).toEqual({ claimed: 2, published: 2, retried: 0, deadLettered: 0 });
    expect(calls).toEqual(['016:1', '035:1', '016:2', '035:2']);
    const published = updates("SET status = 'PUBLISHED'");
    expect(published.map((p) => p[0])).toEqual(['1', '2']);
  });

  it('claims only the case-events topic and honours the sync-signal grace window', async () => {
    const { pool, statements } = fakePool([]);
    const drain = new LabOutboxDrain({
      ...baseOpts,
      graceMs: 2500,
      pool,
      consumers: [],
    });
    await drain.runOnce();
    const claim = statements[0];
    expect(claim?.sql).toContain('sf_application_case.outbox_event');
    expect(claim?.sql).toContain('FOR UPDATE SKIP LOCKED');
    expect(claim?.params[0]).toBe(CASE_EVENTS_TOPIC);
    expect(claim?.params[1]).toBe(2500);
  });

  it('acknowledges non-StateChanged domain events without delivering them', async () => {
    const handle = vi.fn(async () => undefined);
    const other = stateChanged(3, { event_type: 'ApplicationDraftCreated' });
    const { pool, updates } = fakePool([row(3, APP, other)]);
    const drain = new LabOutboxDrain({
      ...baseOpts,
      pool,
      consumers: [{ name: 'CMP016', handle }],
    });
    const result = await drain.runOnce();
    expect(handle).not.toHaveBeenCalled();
    expect(result.published).toBe(1);
    expect(updates("SET status = 'PUBLISHED'")).toHaveLength(1);
  });

  it('retries a failing event, blocks later rows of the same application only', async () => {
    const seen: string[] = [];
    const consumers: OutboxConsumer[] = [
      {
        name: 'CMP016',
        async handle(e) {
          seen.push(`${e.aggregate_id}:${e.aggregate_version}`);
          if (e.aggregate_id === APP) {
            throw Object.assign(new Error('temporal down'), { code: 'SF-SYS-004' });
          }
        },
      },
    ];
    const { pool, updates } = fakePool([row(1, APP), row(2, APP), row(3, APP2)]);
    const warn = vi.fn();
    const drain = new LabOutboxDrain({ ...baseOpts, pool, consumers, logger: { warn } });
    const result = await drain.runOnce();
    expect(result).toEqual({ claimed: 3, published: 1, retried: 1, deadLettered: 0 });
    expect(seen).toEqual([`${APP}:1`, `${APP2}:3`]);
    const retry = updates('SET attempts = attempts + 1, last_error_code');
    expect(retry).toHaveLength(1);
    expect(retry[0]).toEqual(['1', expect.any(String), 'CMP016_SF_SYS_004', backoffMs(0)]);
    // seq 2 was released, never published or retried
    const released = updates('SET lease_owner = NULL, lease_expires_at = NULL\n');
    expect(released.map((p) => p[0])).toEqual(['2']);
    expect(JSON.stringify(warn.mock.calls)).not.toContain('temporal down');
  });

  it('dead-letters an event after maxAttempts', async () => {
    const consumers: OutboxConsumer[] = [
      {
        name: 'CMP035',
        async handle() {
          throw new Error('boom');
        },
      },
    ];
    const r = row(1);
    r.attempts = 2;
    const { pool, updates } = fakePool([r]);
    const drain = new LabOutboxDrain({ ...baseOpts, pool, consumers });
    const result = await drain.runOnce();
    expect(result.deadLettered).toBe(1);
    expect(updates("SET status = 'DEAD_LETTERED'")[0]?.[2]).toMatch(/^CMP035_/);
  });

  it('is LOCAL/CI only', () => {
    const { pool } = fakePool([]);
    expect(() => new LabOutboxDrain({ pool, consumers: [], environment: 'PRODUCTION' })).toThrow(
      /refused in PRODUCTION/,
    );
    expect(() => new LabOutboxDrain({ pool, consumers: [], environment: 'UAT' })).toThrow();
    expect(() => new LabOutboxDrain({ pool, consumers: [], environment: 'CI' })).not.toThrow();
  });

  it('start() polls and stop() drains the in-flight poll', async () => {
    const handle = vi.fn(async () => undefined);
    const { pool } = fakePool([row(1)]);
    const drain = new LabOutboxDrain({
      ...baseOpts,
      pool,
      intervalMs: 5,
      consumers: [{ name: 'CMP016', handle }],
    });
    drain.start();
    await vi.waitFor(() => expect(handle).toHaveBeenCalledTimes(1));
    await drain.stop();
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it('produces catalogue-safe error codes', () => {
    expect(drainErrorCode('CMP016', { code: 'SF-WF-001' })).toBe('CMP016_SF_WF_001');
    expect(drainErrorCode('CMP016', new Error('x'))).toBe('CMP016_ERROR');
  });
});

describe('A5 LabWorkflowBridge.advanceFromOutbox', () => {
  class Cmp016Error extends Error {
    override readonly name = 'Cmp016Error';
    constructor(
      readonly code: string,
      readonly details: { code: string }[] = [],
    ) {
      super(code);
    }
  }

  function bridge(
    service: Partial<WorkflowServiceLike>,
    alreadyApplied?: (t: string, e: string) => Promise<boolean>,
  ) {
    const svc = {
      startInstance: vi.fn(async () => ({ instance_id: APP, temporal_workflow_id: 'x' })),
      onCaseTransitionCommitted: vi.fn(async () => ({
        temporal_advanced: true as const,
        signal_id: APP,
      })),
      ...service,
    } as unknown as WorkflowServiceLike;
    return {
      svc,
      bridge: new LabWorkflowBridge({
        service: () => svc,
        cellId: 'cell-lab-1',
        workloadActorId: INDEXER,
        ...(alreadyApplied ? { alreadyApplied } : {}),
      }),
    };
  }

  it('signals CMP-016 with the rebuilt committed record and the outbox event id', async () => {
    const { svc, bridge: b } = bridge({});
    const env = stateChanged(4);
    await expect(b.advanceFromOutbox(env)).resolves.toBe('DELIVERED');
    const [ctx, record, eventId] = (svc.onCaseTransitionCommitted as ReturnType<typeof vi.fn>).mock
      .calls[0] as [WorkflowContextLike, Record<string, unknown>, string];
    expect(ctx.actor).toEqual({ type: 'SYSTEM', id: INDEXER });
    expect(ctx.tenant_id).toBe(TENANT);
    expect(record['domain_committed']).toBe(true);
    expect(record['command_type']).toBe('MARK_RECEIVED');
    expect(eventId).toBe(env.event_id);
  });

  it('does not re-signal an event CMP-016 already applied (inbox hit)', async () => {
    const { svc, bridge: b } = bridge({}, async () => true);
    await expect(b.advanceFromOutbox(stateChanged(4))).resolves.toBe('ALREADY_APPLIED');
    expect(svc.onCaseTransitionCommitted).not.toHaveBeenCalled();
  });

  it('starts a missing instance once, then delivers', async () => {
    const onCase = vi
      .fn()
      .mockRejectedValueOnce(new Cmp016Error('SF-SYS-002'))
      .mockResolvedValueOnce({ temporal_advanced: true, signal_id: APP });
    const { svc, bridge: b } = bridge({ onCaseTransitionCommitted: onCase });
    await expect(b.advanceFromOutbox(stateChanged(1))).resolves.toBe('DELIVERED');
    expect(svc.startInstance).toHaveBeenCalledWith(expect.objectContaining({ tenant_id: TENANT }), {
      application_id: APP,
      workflow_version_id: WF_VERSION,
    });
    expect(onCase).toHaveBeenCalledTimes(2);
  });

  it('treats a no-longer-running instance as terminal, and rethrows other failures', async () => {
    const stopped = bridge({
      onCaseTransitionCommitted: vi.fn(async () => {
        throw new Cmp016Error('SF-WF-001', [{ code: 'INSTANCE_NOT_RUNNING' }]);
      }),
    });
    await expect(stopped.bridge.advanceFromOutbox(stateChanged(9))).resolves.toBe(
      'INSTANCE_NOT_RUNNING',
    );
    const down = bridge({
      onCaseTransitionCommitted: vi.fn(async () => {
        throw new Cmp016Error('SF-SYS-004', [{ code: 'TEMPORAL_NOT_CONNECTED' }]);
      }),
    });
    await expect(down.bridge.advanceFromOutbox(stateChanged(9))).rejects.toThrow();
  });
});

describe('A5 CMP-035 live case projection', () => {
  it('declares a valid published projection rule for ApplicationStateChanged', () => {
    expect(isProjectionRule(LAB_CASE_PROJECTION_RULE)).toBe(true);
    expect(LAB_CASE_PROJECTION_RULE.topic).toBe(CASE_EVENTS_TOPIC);
  });

  it('indexes a state change into sf_search with opaque facets, and ignores replays', async () => {
    const store = new MemorySearchStore();
    const indexer = createLabCaseSearchIndexer({
      store,
      indexerActorId: INDEXER,
      environment: 'CI',
    });
    const env = stateChanged(5, { data: { to_state: 'UNDER_SCRUTINY' } });
    const first = await indexer.handle(env);
    expect(first.outcome).toBe('INDEXED');
    expect(store.documents).toHaveLength(1);
    expect(store.documents[0]?.facets).toEqual({
      application_ref: APP,
      case_state: 'UNDER_SCRUTINY',
      tenant_service_binding_id: '0d15bae4-0002-4000-8000-0d15bae40002',
    });
    expect((await indexer.handle(env)).outcome).toBe('DUPLICATE');
    const later = stateChanged(6, { data: { to_state: 'DECISION_PENDING' } });
    expect((await indexer.handle(later)).outcome).toBe('INDEXED');
    expect(store.documents).toHaveLength(1);
    expect(store.documents[0]?.facets['case_state']).toBe('DECISION_PENDING');
  });

  it('refuses to build the SIMULATED rule source in PRODUCTION', () => {
    expect(() =>
      createLabCaseSearchIndexer({
        store: new MemorySearchStore(),
        indexerActorId: INDEXER,
        environment: 'PRODUCTION',
      }),
    ).toThrow();
  });
});
