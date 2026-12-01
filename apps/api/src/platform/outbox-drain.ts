import { randomUUID } from 'node:crypto';
import { assertSimulatorEnvironment } from './simulators.js';

/** Local logger shape — do not import from workflow.ts (breaks deps:graph no-circular). */
export interface DrainLogger {
  warn(detail: Record<string, unknown>, message: string): void;
}

/**
 * SAMPLE_LAB in-process drain of the CMP-015 outbox (LOCAL/CI only). The production path is the
 * CMP-038 relay over Kafka; the lab host has no broker, so without this drain every
 * `ApplicationStateChanged` row that the post-commit Temporal signal missed (DEFERRED_TO_OUTBOX)
 * stays PENDING forever and CMP-016 / CMP-035 never see it.
 *
 * Scope is deliberately narrow: only the `sf.application-case.events.v1` topic. `ApplicationStateChanged`
 * rows are delivered at-least-once, in `seq` order per partition key, to consumer callbacks that
 * are idempotent on `event_id` (CMP-016 and CMP-035 both record an inbox row); other event types
 * on the topic are acknowledged without delivery. `sf.audit.ingest.v1` rows are left PENDING. It connects as a
 * login that is a member of `sf_outbox_publisher` only; it never touches domain tables.
 */

export const CASE_EVENTS_TOPIC = 'sf.application-case.events.v1';
export const STATE_CHANGED_EVENT = 'ApplicationStateChanged';

/** Structural subset of SF-CON-EVENT-ENVELOPE as written by CMP-015. */
export interface StateChangedEnvelope {
  event_id: string;
  event_type: string;
  schema_version: number;
  tenant_id: string;
  cell_id: string;
  aggregate_type: string;
  aggregate_id: string;
  aggregate_version: number;
  occurred_at: string;
  correlation_id: string;
  actor: { type: string; id: string };
  data: Record<string, unknown>;
}

export interface SqlPoolLike {
  query<R = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: R[]; rowCount: number | null }>;
}

export interface OutboxConsumer {
  /** Stable name used only for logs and last_error_code attribution. */
  name: string;
  handle(envelope: StateChangedEnvelope): Promise<unknown>;
}

export interface LabOutboxDrainOptions {
  pool: SqlPoolLike;
  consumers: readonly OutboxConsumer[];
  environment: string;
  workerId?: string;
  logger?: DrainLogger;
  /** Rows younger than this are left to the synchronous post-commit signal first. */
  graceMs?: number;
  batchSize?: number;
  leaseMs?: number;
  intervalMs?: number;
  maxAttempts?: number;
  clock?: () => number;
}

interface ClaimedRow {
  seq: string;
  event_id: string;
  partition_key: string;
  envelope: StateChangedEnvelope;
  attempts: number;
}

export interface DrainResult {
  claimed: number;
  published: number;
  retried: number;
  deadLettered: number;
}

/** Linear allowlist — no nested-quantifier regex on consumer/error strings (semgrep regex_dos). */
export function drainErrorCode(consumer: string, err: unknown): string {
  const raw = `${consumer}_${
    (err as { code?: unknown })?.code ?? (err as { name?: unknown })?.name ?? 'FAILED'
  }`
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_');
  let out = '';
  for (let i = 0; i < raw.length && out.length < 64; i += 1) {
    const ch = raw.charAt(i);
    if (!ch) break;
    if (out.length === 0) {
      if (ch >= 'A' && ch <= 'Z') out += ch;
      continue;
    }
    if ((ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9') || ch === '_') out += ch;
  }
  return out.length >= 2 ? out : 'CONSUMER_FAILED';
}

export function backoffMs(attempts: number): number {
  return Math.min(60_000, 1_000 * 2 ** Math.max(0, attempts));
}

export class LabOutboxDrain {
  private timer: NodeJS.Timeout | undefined;
  private running = false;
  private inFlight: Promise<DrainResult> | undefined;
  private readonly workerId: string;
  private readonly graceMs: number;
  private readonly batchSize: number;
  private readonly leaseMs: number;
  private readonly intervalMs: number;
  private readonly maxAttempts: number;

  constructor(private readonly opts: LabOutboxDrainOptions) {
    assertSimulatorEnvironment(opts.environment);
    this.workerId = `${opts.workerId ?? 'sample-lab-outbox-drain'}:${randomUUID()}`;
    this.graceMs = opts.graceMs ?? 2_000;
    this.batchSize = opts.batchSize ?? 25;
    this.leaseMs = opts.leaseMs ?? 30_000;
    this.intervalMs = opts.intervalMs ?? 1_500;
    this.maxAttempts = opts.maxAttempts ?? 8;
  }

  /** Starts the polling loop; never throws (a failing poll is logged and retried). */
  start(): void {
    if (this.timer) return;
    this.running = true;
    const tick = () => {
      if (!this.running) return;
      this.inFlight = this.runOnce().catch((err: unknown) => {
        this.opts.logger?.warn(
          { error: { code: drainErrorCode('DRAIN', err) } },
          'outbox drain poll failed',
        );
        return { claimed: 0, published: 0, retried: 0, deadLettered: 0 };
      });
      void this.inFlight.finally(() => {
        if (this.running) this.timer = setTimeout(tick, this.intervalMs);
      });
    };
    this.timer = setTimeout(tick, 0);
  }

  async stop(): Promise<void> {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    await this.inFlight;
  }

  async runOnce(): Promise<DrainResult> {
    const rows = await this.claim();
    const result: DrainResult = { claimed: rows.length, published: 0, retried: 0, deadLettered: 0 };
    const blocked = new Set<string>();
    for (const row of rows) {
      if (blocked.has(row.partition_key)) {
        await this.release(row);
        continue;
      }
      const failure = await this.deliver(row);
      if (!failure) {
        await this.markPublished(row);
        result.published += 1;
        continue;
      }
      blocked.add(row.partition_key);
      if (row.attempts + 1 >= this.maxAttempts) {
        await this.markDeadLettered(row, failure);
        result.deadLettered += 1;
      } else {
        await this.scheduleRetry(row, failure);
        result.retried += 1;
      }
    }
    return result;
  }

  private async deliver(row: ClaimedRow): Promise<string | null> {
    // Other CMP-015 domain events share the partition key and ordering rule but have no lab
    // consumer; they are acknowledged so they never block a later state change.
    if (row.envelope.event_type !== STATE_CHANGED_EVENT) return null;
    for (const consumer of this.opts.consumers) {
      try {
        await consumer.handle(row.envelope);
      } catch (err) {
        const code = drainErrorCode(consumer.name, err);
        this.opts.logger?.warn(
          { event_id: row.event_id, consumer: consumer.name, error: { code } },
          'outbox drain consumer failed',
        );
        return code;
      }
    }
    return null;
  }

  private async claim(): Promise<ClaimedRow[]> {
    const { rows } = await this.opts.pool.query<ClaimedRow>(
      `WITH due AS (
         SELECT o.seq FROM sf_application_case.outbox_event o
          WHERE o.status = 'PENDING'
            AND o.topic = $1
            AND o.next_attempt_at <= now()
            AND o.created_at <= now() - ($2::int * interval '1 millisecond')
            AND (o.lease_expires_at IS NULL OR o.lease_expires_at < now())
            AND NOT EXISTS (
              SELECT 1 FROM sf_application_case.outbox_event p
               WHERE p.partition_key = o.partition_key AND p.seq < o.seq
                 AND p.topic = o.topic AND p.status <> 'PUBLISHED')
          ORDER BY o.seq
          LIMIT $3
          FOR UPDATE SKIP LOCKED)
       UPDATE sf_application_case.outbox_event o
          SET lease_owner = $4, lease_expires_at = now() + ($5::int * interval '1 millisecond')
         FROM due
        WHERE o.seq = due.seq
       RETURNING o.seq::text AS seq, o.event_id, o.partition_key, o.envelope, o.attempts`,
      [CASE_EVENTS_TOPIC, this.graceMs, this.batchSize, this.workerId, this.leaseMs],
    );
    return [...rows].sort((a, b) => Number(BigInt(a.seq) - BigInt(b.seq)));
  }

  private async markPublished(row: ClaimedRow): Promise<void> {
    await this.opts.pool.query(
      `UPDATE sf_application_case.outbox_event
          SET status = 'PUBLISHED', published_at = now(), lease_owner = NULL,
              lease_expires_at = NULL, last_error_code = NULL
        WHERE seq = $1::bigint AND lease_owner = $2`,
      [row.seq, this.workerId],
    );
  }

  private async release(row: ClaimedRow): Promise<void> {
    await this.opts.pool.query(
      `UPDATE sf_application_case.outbox_event SET lease_owner = NULL, lease_expires_at = NULL
        WHERE seq = $1::bigint AND lease_owner = $2`,
      [row.seq, this.workerId],
    );
  }

  private async scheduleRetry(row: ClaimedRow, code: string): Promise<void> {
    await this.opts.pool.query(
      `UPDATE sf_application_case.outbox_event
          SET attempts = attempts + 1, last_error_code = $3, lease_owner = NULL,
              lease_expires_at = NULL,
              next_attempt_at = now() + ($4::int * interval '1 millisecond')
        WHERE seq = $1::bigint AND lease_owner = $2`,
      [row.seq, this.workerId, code, backoffMs(row.attempts)],
    );
  }

  private async markDeadLettered(row: ClaimedRow, code: string): Promise<void> {
    await this.opts.pool.query(
      `UPDATE sf_application_case.outbox_event
          SET status = 'DEAD_LETTERED', attempts = attempts + 1, last_error_code = $3,
              lease_owner = NULL, lease_expires_at = NULL
        WHERE seq = $1::bigint AND lease_owner = $2`,
      [row.seq, this.workerId, code],
    );
    this.opts.logger?.warn(
      { event_id: row.event_id, error: { code } },
      'outbox drain dead-lettered an event',
    );
  }
}

/**
 * Rebuilds the SF-CON-COMMAND-TRANSITION record CMP-016 consumes from a committed
 * `ApplicationStateChanged` envelope. The envelope is only written in the CMP-015 domain
 * transaction, so its existence proves DOMAIN_COMMITTED; `command_id` is derived from the event id
 * so replays of the same event always carry the same Temporal signal id.
 */
export function commandTransitionFromStateChanged(
  envelope: StateChangedEnvelope,
  commandId: (eventId: string) => string,
): Record<string, unknown> {
  const data = envelope.data;
  const str = (key: string): string => {
    const value = data[key];
    if (typeof value !== 'string' || value.length === 0) {
      throw Object.assign(new Error(`state-changed event missing ${key}`), {
        code: 'EVENT_FIELD_MISSING',
      });
    }
    return value;
  };
  return {
    contract_id: 'SF-CON-COMMAND-TRANSITION',
    contract_status: 'FROZEN',
    freeze_status: 'FROZEN',
    tenant_id: envelope.tenant_id,
    application_id: str('application_id'),
    command_id: commandId(envelope.event_id),
    command_type: str('command'),
    phase: 'DOMAIN_COMMITTED',
    expected_state: str('from_state'),
    pin_set: { workflow_version_id: str('workflow_version_id') },
    authz_decision_id: str('authz_decision_id'),
    authz_policy_revision: str('authz_policy_revision'),
    idempotency_key: `${str('application_id')}:${envelope.aggregate_version}`,
    correlation_id: envelope.correlation_id,
    domain_committed: true,
    temporal_advanced: false,
    open_domain_txn_has_temporal_network: false,
  };
}
