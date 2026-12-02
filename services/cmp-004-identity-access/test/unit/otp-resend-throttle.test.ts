import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { SimulatedDigiLockerIdentityAdapter } from '../../src/adapters/digilocker.js';
import { SimulatedIdpAdapter } from '../../src/adapters/idp.js';
import { SimulatedOtpAdapter } from '../../src/adapters/otp.js';
import { IdentityService, OTP_RESEND_AFTER_MS } from '../../src/commands.js';
import { simulatedBinding } from '../../src/bindings.js';
import {
  DEFAULT_IDENTITY_RATE_LIMIT_MAX,
  DEFAULT_IDENTITY_RATE_LIMIT_WINDOW_MS,
} from '../../src/http/rate-limit.js';
import { registerIdentityAccess } from '../../src/plugin.js';
import {
  IdentityContextResolver,
  IdentityPrincipalVerifier,
  type SessionDirectory,
  type SessionLookupRow,
} from '../../src/principal-verifier.js';
import { tokenFingerprint } from '../../src/hashing.js';
import { ContractAuthorizer } from '../doubles/authorizer.js';
import {
  createMemoryIdentityPool,
  emptyIdentityStore,
  type MemoryIdentityStore,
} from './memory-pool.js';

const PEPPER = 'unit-pepper-otp-resend-aaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const OTP_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const IDP_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const DL_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

class MemoryDirectory implements SessionDirectory {
  constructor(private readonly store: MemoryIdentityStore) {}
  async lookupByToken(token: string): Promise<SessionLookupRow | null> {
    const hash = tokenFingerprint(token);
    const row = this.store.lookups.find((l) => l.token_hash === hash && l.status === 'ACTIVE');
    if (!row) return null;
    return {
      session_id: row.session_id,
      actor_type: row.actor_type as 'CITIZEN' | 'OFFICER',
      subject_id: row.subject_id,
      tenant_id: row.tenant_id,
      assurance: row.assurance as SessionLookupRow['assurance'],
      status: row.status,
      expires_at: row.expires_at,
      role_codes: [],
    };
  }
}

describe('A10 OTP resend throttle and production defaults', () => {
  it('refuses a second challenge for the same mobile within resend_after (429)', async () => {
    let nowMs = Date.parse('2026-10-04T12:00:00.000Z');
    const store = emptyIdentityStore();
    const pool = createMemoryIdentityPool(store);
    const commands = new IdentityService({
      pool,
      pepper: PEPPER,
      otp: new SimulatedOtpAdapter(
        simulatedBinding({ id: OTP_ID, connector_type: 'OTP', simulator_version: 'otp-sim-1' }),
        PEPPER,
      ),
      idp: new SimulatedIdpAdapter(
        simulatedBinding({
          id: IDP_ID,
          connector_type: 'DEPARTMENT_API',
          simulator_version: 'idp-sim-1',
        }),
        PEPPER,
      ),
      digilocker: new SimulatedDigiLockerIdentityAdapter(
        simulatedBinding({
          id: DL_ID,
          connector_type: 'DIGILOCKER',
          simulator_version: 'dl-sim-1',
        }),
        PEPPER,
      ),
      authorizer: new ContractAuthorizer(),
      audit: { append: async () => undefined },
      clock: () => new Date(nowMs),
      testRunId: 'otp-resend-run',
    });
    const directory = new MemoryDirectory(store);
    const app = Fastify({ logger: false });
    await registerIdentityAccess(app, {
      prefix: '/v1',
      commands,
      verifier: new IdentityPrincipalVerifier(directory),
      resolveContext: new IdentityContextResolver(directory, 'cell-01'),
      cellId: 'cell-01',
      rateLimitMax: 10_000,
    });

    const first = await app.inject({
      method: 'POST',
      url: '/v1/identity/citizen/otp/challenges',
      payload: { channel: '+919876543210' },
      headers: { 'idempotency-key': randomUUID() },
    });
    expect(first.statusCode).toBe(200);

    const tooSoon = await app.inject({
      method: 'POST',
      url: '/v1/identity/citizen/otp/challenges',
      payload: { channel: '+919876543210' },
      headers: { 'idempotency-key': randomUUID() },
    });
    expect(tooSoon.statusCode).toBe(429);
    expect(tooSoon.json()).toMatchObject({ error_code: 'SF-RATE-001' });

    nowMs += OTP_RESEND_AFTER_MS + 1;
    const afterGap = await app.inject({
      method: 'POST',
      url: '/v1/identity/citizen/otp/challenges',
      payload: { channel: '+919876543210' },
      headers: { 'idempotency-key': randomUUID() },
    });
    expect(afterGap.statusCode).toBe(200);
    await app.close();
  });

  it('keeps a safe lab IP default when SF_IDENTITY_RATE_LIMIT_MAX is absent', () => {
    expect(DEFAULT_IDENTITY_RATE_LIMIT_MAX).toBe(60);
    expect(DEFAULT_IDENTITY_RATE_LIMIT_WINDOW_MS).toBe(60_000);
    expect(DEFAULT_IDENTITY_RATE_LIMIT_MAX).toBeLessThan(3000);
  });
});

describe('C5 OTP limit profiles (lab vs production)', () => {
  it('production profile matches owner-accepted caps', async () => {
    const { PRODUCTION_OTP_LIMITS, resolveOtpLimits } = await import('../../src/otp-limits.js');
    expect(PRODUCTION_OTP_LIMITS.resendAfterMs).toBe(60_000);
    expect(PRODUCTION_OTP_LIMITS.channelFailedAttemptBudget).toBe(5);
    expect(PRODUCTION_OTP_LIMITS.channelChallengeHourlyCap).toBe(10);
    expect(PRODUCTION_OTP_LIMITS.ipRateLimitMax).toBe(60);
    expect(PRODUCTION_OTP_LIMITS.ipRateLimitWindowMs).toBe(3_600_000);
    expect(resolveOtpLimits({ SF_CMP004_OTP_PROFILE: 'production' }).profile).toBe('production');
    expect(resolveOtpLimits({ SF_ENVIRONMENT: 'PRODUCTION' }).resendAfterMs).toBe(60_000);
    expect(resolveOtpLimits({ SF_CMP004_OTP_PROFILE: 'lab' }).resendAfterMs).toBe(30_000);
  });
});
