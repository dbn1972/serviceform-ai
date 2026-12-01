import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GET as readApplicationRoute } from '../app/api/portal/applications/[id]/route';
import { IndicativeResult } from '../components/CertificateDetail';
import {
  evaluateIndicativeChecks,
  indicativeSummary,
  indicativeTitle,
} from '../lib/portal/indicative';
import type { PlatformApplication } from '../lib/portal/applications';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const API = 'http://platform.test';
const CASE_ID = '11111111-2222-4333-8444-555555555555';
const CITIZEN_ID = '99999999-8888-4777-8666-555555555555';
const TOKEN = 'T'.repeat(43);
const FORM = '0d15ba00-0010-4000-8000-0d15ba000010';

const CHECKS = [
  { pointer: '/residence_duration_months', minimum: 12, label: 'Residence of 12 months or more' },
];

function caseOf(state: string): PlatformApplication {
  return {
    application_id: CASE_ID,
    state,
    aggregate_version: 3,
    created_at: '2026-11-24T10:00:00.000Z',
    updated_at: '2026-11-24T10:00:00.000Z',
    submitted_at: '2026-11-24T10:00:00.000Z',
    pins: {
      tenant_service_binding_id: '0d15ba00-0002-4000-8000-0d15ba0000d2',
      form_version_id: FORM,
    },
  } as PlatformApplication;
}

beforeAll(() => {
  process.env['SF_API_BASE_URL'] = API;
  process.env['SF_PORTAL_PLACEMENT_FILE'] = join(
    ROOT,
    'fixtures/lab/platform/placement.citizen.json',
  );
});
afterEach(() => vi.unstubAllGlobals());

function host(months: number) {
  const routes: Record<string, { status: number; body: Record<string, unknown> }> = {
    'GET /v1/identity/me': {
      status: 200,
      body: { actor_type: 'CITIZEN', subject_id: CITIZEN_ID, assurance: 'OTP' },
    },
    [`GET /v1/applications/${CASE_ID}`]: {
      status: 200,
      body: { application: caseOf('SUBMITTED') },
    },
    [`GET /v1/applications/${CASE_ID}/working-data`]: {
      status: 200,
      body: { working_data: { data: { residence_duration_months: months } } },
    },
  };
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const route = routes[`${init.method ?? 'GET'} ${url.replace(API, '')}`] ?? {
      status: 404,
      body: {},
    };
    return new Response(JSON.stringify(route.body), { status: route.status });
  });
}

const read = () =>
  readApplicationRoute(
    new Request(`http://127.0.0.1:3000/api/portal/applications/${CASE_ID}`, {
      headers: { host: '127.0.0.1:3000', cookie: `sf_citizen_session=${TOKEN}` },
    }),
    { params: Promise.resolve({ id: CASE_ID }) },
  );

describe('indicative check shared by preview and status (UAT A15)', () => {
  it('evaluates the same rule for the same answers', () => {
    expect(evaluateIndicativeChecks(CHECKS, { residence_duration_months: 12 })[0]?.pass).toBe(true);
    expect(evaluateIndicativeChecks(CHECKS, { residence_duration_months: 3 })[0]).toMatchObject({
      pass: false,
      value: 3,
    });
    expect(evaluateIndicativeChecks(CHECKS, {})[0]).toMatchObject({ pass: false, value: null });
    expect(indicativeSummary([], { a: 1 })).toBeNull();
    expect(indicativeSummary(CHECKS, null)).toBeNull();
  });

  it('GET application returns the stored indicative result, labelled advisory', async () => {
    host(3);
    const body = (await (await read()).json()) as { application: { indicative?: unknown } };
    expect(body.application.indicative).toMatchObject({
      advisory: true,
      checks: [{ pass: false, value: 3, minimum: 12 }],
    });
  });

  it('status page text matches the apply preview title and says it is not a decision', async () => {
    host(18);
    const body = (await (await read()).json()) as {
      application: { indicative: Parameters<typeof IndicativeResult>[0]['summary'] };
    };
    const html = renderToStaticMarkup(<IndicativeResult summary={body.application.indicative} />);
    expect(html).toContain(indicativeTitle(true));
    expect(html).toContain('not a decision');
    expect(html).not.toContain('Not evaluated yet');
    const notMet = renderToStaticMarkup(
      <IndicativeResult
        summary={indicativeSummary(CHECKS, { residence_duration_months: 3 }) ?? undefined}
      />,
    );
    expect(notMet).toContain(indicativeTitle(false));
  });

  it('says plainly when the service defines no indicative check', () => {
    const html = renderToStaticMarkup(<IndicativeResult summary={undefined} />);
    expect(html).toContain('No indicative check is defined');
  });
});
