import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Fastify from 'fastify';
import type { RequestContext } from '@serviceform/contracts';
import { describe, expect, it } from 'vitest';
import { registerLabDocumentUploadSimulators } from '../src/platform/document-upload.js';
import { assertRejectHasReasonCode } from '../src/platform/reject-reason.js';
import { registerLabRuleAdvisoryRoutes } from '../src/platform/rule-advisory.js';
import {
  StudioPublishedRulePackPort,
  StudioRuleEvaluationPort,
  readReasonCodes,
} from '../src/platform/rules.js';

const ROOT = join(import.meta.dirname, '../../..');
const TENANT = '0d15ba00-0001-4000-8000-0d15ba0000d1';
const APP = '0d15ba00-0a00-4000-8000-0d15ba000a01';
const DOC = '0d15ba00-00c8-4000-8000-0d15ba0000c8';

function ctx(type: 'OFFICER' | 'CITIZEN' = 'OFFICER'): RequestContext {
  return {
    tenant_id: TENANT,
    cell_id: 'cell-local',
    actor: { type, id: '0d15ba00-0f02-4000-8000-0d15ba000f02' },
    roles: ['SAMPLE_LAB_CASE_OFFICER'],
    jurisdiction_ids: [],
    auth_assurance: 'MFA',
    correlation_id: '0d15ba00-00c3-4000-8000-0d15ba0000c3',
    trace_id: '0af7651916cd43dd8448eb211c80319c',
  } as RequestContext;
}

// UAT A7: the platform refuses a REJECT that carries no reason.
describe('assertRejectHasReasonCode', () => {
  it('refuses RECORD_REJECTED / REJECT without a reason_code (SF-SYS-003)', () => {
    for (const command of ['RECORD_REJECTED', 'REJECT']) {
      for (const body of [
        { command },
        { command, reason_code: '' },
        { command, reason_code: null },
        { command, reason_code: 42 },
      ]) {
        let caught: unknown;
        try {
          assertRejectHasReasonCode(body);
        } catch (err) {
          caught = err;
        }
        expect(caught).toMatchObject({
          code: 'SF-SYS-003',
          statusCode: 400,
          details: [{ code: 'REASON_CODE_REQUIRED', pointer: '/reason_code' }],
        });
      }
    }
  });

  it('lets a reasoned reject and every other command through', () => {
    expect(() =>
      assertRejectHasReasonCode({ command: 'RECORD_REJECTED', reason_code: 'DETAILS_MISMATCH' }),
    ).not.toThrow();
    expect(() => assertRejectHasReasonCode({ command: 'RECORD_APPROVED' })).not.toThrow();
    expect(() => assertRejectHasReasonCode({ command: 'RAISE_DEFICIENCY' })).not.toThrow();
    expect(() => assertRejectHasReasonCode(null)).not.toThrow();
  });

  it('keeps the lab catalogue fixture aligned with the package source', () => {
    const fixture = JSON.parse(
      readFileSync(join(ROOT, 'fixtures/lab/platform/reject-reason-catalogue.json'), 'utf8'),
    ) as { reasons: { reason_code: string }[]; environment_label: string };
    const src = readFileSync(
      join(ROOT, 'packages/m10-sample-lab/src/reject-reason-catalogue.ts'),
      'utf8',
    );
    expect(fixture.environment_label).toBe('SAMPLE_LAB');
    for (const { reason_code } of fixture.reasons) {
      expect(src).toContain(`reason_code: '${reason_code}'`);
    }
  });
});

describe('advisory rule outcome', () => {
  const PACK = {
    rule_pack_id: 'lab.studio.residence-period',
    engine: 'GORULES',
    jdm: { nodes: [], edges: [] },
    outcome_field: 'eligibility',
    reason_codes_field: 'reasons',
  };
  const packs = new StudioPublishedRulePackPort({
    read: async () => ({ document_id: DOC, payload: PACK }),
    isNotFound: () => false,
    notFound: () => new Error('nf'),
  });
  const evaluator = new StudioRuleEvaluationPort({
    packs,
    engine: {
      evaluate: async () => ({
        outputs: {
          eligibility: 'REFER_TO_OFFICER',
          reasons: ['DURATION_SHORT', 'duration_short', 7, 'ADDRESS_PRESENT', 'DURATION_SHORT'],
        },
      }),
    },
    loadCase: async () => ({ rule_version_id: DOC, inputs: {} }),
    refuse: (code) => Object.assign(new Error(code), { details: [{ code }] }),
  });

  it('returns outcome + de-duplicated valid reason codes, labelled advisory', async () => {
    const out = await evaluator.evaluateAdvisory({ tenant_id: TENANT, correlation_id: 'c' }, APP);
    expect(out).toMatchObject({
      outcome: 'REFER_TO_OFFICER',
      reason_codes: ['ADDRESS_PRESENT', 'DURATION_SHORT'],
      rule_pack_id: 'lab.studio.residence-period',
      rule_version_id: DOC,
      advisory: true,
    });
    expect(readReasonCodes('nope')).toEqual([]);
  });

  async function server(
    opts: {
      actor?: 'OFFICER' | 'CITIZEN';
      application?: number;
      workingData?: number;
      evaluator?: typeof evaluator | undefined;
      noContext?: boolean;
    } = {},
  ) {
    const app = Fastify();
    await registerLabRuleAdvisoryRoutes(app, {
      resolveContext: async () => (opts.noContext ? null : ctx(opts.actor ?? 'OFFICER')),
      cases: () => ({
        getApplication: async () => ({ status: opts.application ?? 200, body: {} }),
        getWorkingData: async () => ({ status: opts.workingData ?? 200, body: {} }),
      }),
      evaluator: () => ('evaluator' in opts ? opts.evaluator : evaluator),
    });
    return app;
  }
  const get = (app: Awaited<ReturnType<typeof server>>, id = APP) =>
    app.inject({ method: 'GET', url: `/v1/applications/${id}/rule-outcome` });

  it('serves the advisory outcome to an officer who can read the case', async () => {
    const res = await get(await server());
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.json()).toMatchObject({
      available: true,
      advisory: true,
      outcome: 'REFER_TO_OFFICER',
      reason_codes: ['ADDRESS_PRESENT', 'DURATION_SHORT'],
    });
  });

  it('refuses citizens, anonymous callers, bad ids and unreadable cases before evaluating', async () => {
    expect((await get(await server({ actor: 'CITIZEN' }))).statusCode).toBe(403);
    expect((await get(await server({ noContext: true }))).statusCode).toBe(401);
    expect((await get(await server(), 'not-a-uuid')).statusCode).toBe(400);
    expect((await get(await server({ application: 403 }))).statusCode).toBe(403);
    expect((await get(await server({ workingData: 404 }))).statusCode).toBe(404);
  });

  it('reports unavailable (still advisory) when rules are not mounted or the pin is missing', async () => {
    const unmounted = await get(await server({ evaluator: undefined }));
    expect(unmounted.json()).toMatchObject({
      available: false,
      advisory: true,
      reason_code: 'RULES_NOT_MOUNTED',
    });
    const failing = new StudioRuleEvaluationPort({
      packs,
      engine: { evaluate: async () => ({ outputs: {} }) },
      loadCase: async () => {
        throw Object.assign(new Error('x'), { details: [{ code: 'RULE_PIN_MISSING' }] });
      },
      refuse: (code) => new Error(code),
    });
    const res = await get(await server({ evaluator: failing }));
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      available: false,
      advisory: true,
      reason_code: 'RULE_PIN_MISSING',
    });
    const opaque = new StudioRuleEvaluationPort({
      packs,
      engine: { evaluate: async () => ({ outputs: {} }) },
      loadCase: async () => {
        throw new Error('boom');
      },
      refuse: (code) => new Error(code),
    });
    expect(await (await get(await server({ evaluator: opaque }))).json()).toMatchObject({
      available: false,
      reason_code: 'RULE_EVALUATION_UNAVAILABLE',
    });
  });
});

describe('SIMULATED document read for the evidence viewer', () => {
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

  async function server(opts: {
    issue?: () => Promise<{ document_id: string; access: { url: string } }>;
    bytes?: Uint8Array | null;
    contentType?: string | null;
    noContext?: boolean;
  }) {
    const reads: { tenant: string; key: string }[] = [];
    const app = Fastify();
    await registerLabDocumentUploadSimulators(app, {
      environment: 'LOCAL',
      storage: {
        readForScan: async (tenant: string, key: string) => {
          reads.push({ tenant, key });
          return opts.bytes === undefined ? PNG : opts.bytes;
        },
      } as never,
      service: {
        getDocument: async () => ({
          status: 'AVAILABLE',
          content_type: opts.contentType === undefined ? 'image/png' : opts.contentType,
        }),
        issueAccess:
          opts.issue ??
          (async () => ({
            document_id: DOC,
            access: {
              url: `sim://storage/${DOC}?key=${encodeURIComponent('t/c/a/b/c/obj')}&exp=1`,
            },
          })),
      } as never,
      resolveContext: async () => (opts.noContext ? null : ctx()),
      placement: { tenant_id: TENANT, cell_id: 'cell-local' },
      workerActorId: '01301301-0000-4000-8000-013013013013',
    });
    return { app, reads };
  }

  it('issues access through CMP-013 then returns bytes with the stored content type', async () => {
    const { app, reads } = await server({});
    const res = await app.inject({ method: 'GET', url: `/v1/simulated/document-reads/${DOC}` });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('image/png');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toContain('no-store');
    expect(new Uint8Array(res.rawPayload)).toEqual(PNG);
    expect(reads).toEqual([{ tenant: TENANT, key: 't/c/a/b/c/obj' }]);
  });

  it('maps an authorization refusal from CMP-013 to 403 without reading storage', async () => {
    const { app, reads } = await server({
      issue: async () => {
        throw Object.assign(new Error('denied'), { statusCode: 403, code: 'SF-AUTH-002' });
      },
    });
    const res = await app.inject({ method: 'GET', url: `/v1/simulated/document-reads/${DOC}` });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ error_code: 'SF-AUTH-002' });
    expect(reads).toEqual([]);
  });

  it('is 401 without a session, 404 for bad ids and missing objects', async () => {
    const anon = await server({ noContext: true });
    expect(
      (await anon.app.inject({ method: 'GET', url: `/v1/simulated/document-reads/${DOC}` }))
        .statusCode,
    ).toBe(401);
    const ok = await server({ bytes: null });
    expect(
      (await ok.app.inject({ method: 'GET', url: `/v1/simulated/document-reads/${DOC}` }))
        .statusCode,
    ).toBe(404);
    expect(
      (await ok.app.inject({ method: 'GET', url: '/v1/simulated/document-reads/nope' })).statusCode,
    ).toBe(404);
  });

  it('refuses to mount outside LOCAL/CI', async () => {
    await expect(
      registerLabDocumentUploadSimulators(Fastify(), {
        environment: 'PRODUCTION',
        storage: {} as never,
        service: {} as never,
        resolveContext: async () => null,
        placement: { tenant_id: TENANT, cell_id: 'c' },
        workerActorId: 'w',
      }),
    ).rejects.toThrow();
  });
});
