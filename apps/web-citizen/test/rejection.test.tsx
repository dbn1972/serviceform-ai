import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GET as readApplicationRoute } from '../app/api/portal/applications/[id]/route';
import { caseTimeline } from '../lib/case-timeline';
import { toPortalApplication, type PlatformApplication } from '../lib/portal/applications';
import { rejectionFromTransitions } from '@serviceform/m10-sample-lab/reject-reason-catalogue';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const API = 'http://platform.test';
const CASE_ID = '11111111-2222-4333-8444-555555555555';
const CITIZEN_ID = '99999999-8888-4777-8666-555555555555';
const TOKEN = 'T'.repeat(43);
const FORM = '0d15ba00-0010-4000-8000-0d15ba000010';

function caseOf(state: string): PlatformApplication {
  return {
    application_id: CASE_ID,
    state,
    aggregate_version: 6,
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

function host(routes: Record<string, { status: number; body: Record<string, unknown> }>) {
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const route = routes[`${init.method ?? 'GET'} ${url.replace(API, '')}`] ?? {
      status: 404,
      body: { error_code: 'SF-SYS-002' },
    };
    return new Response(JSON.stringify(route.body), { status: route.status });
  });
}

const SIGNED_IN = {
  'GET /v1/identity/me': {
    status: 200,
    body: { actor_type: 'CITIZEN', subject_id: CITIZEN_ID, assurance: 'OTP' },
  },
};

const read = () =>
  readApplicationRoute(
    new Request(`http://127.0.0.1:3000/api/portal/applications/${CASE_ID}`, {
      headers: { host: '127.0.0.1:3000', cookie: `sf_citizen_session=${TOKEN}` },
    }),
    { params: Promise.resolve({ id: CASE_ID }) },
  );

// UAT A7: citizen sees the recorded rejection reason; certificate steps disappear after rejection.
describe('citizen rejection projection', () => {
  const view = (reason: string | null) =>
    rejectionFromTransitions([
      { command: 'RECORD_REJECTED', reason_code: reason, aggregate_version: 6 },
    ]);

  it('maps the transition reason_code to rejection_reason and keeps appeal off by default', () => {
    const app = toPortalApplication(
      caseOf('REJECTED'),
      {},
      null,
      'IND-SOC-002',
      view('DETAILS_MISMATCH'),
    );
    expect(app.status).toBe('REJECTED');
    expect(app.rejection_reason).toBe(
      'The details in your application do not match your supporting document.',
    );
    expect(app.rejection_reason_code).toBe('DETAILS_MISMATCH');
    expect(app.appeal_available).toBe(false);
  });

  it('falls back to neutral wording for the legacy code and omits fields when not rejected', () => {
    expect(
      toPortalApplication(caseOf('REJECTED'), {}, null, 'IND-SOC-002', view(null)).rejection_reason,
    ).toBe('The officer recorded a decision on this application.');
    const submitted = toPortalApplication(caseOf('SUBMITTED'), {}, null, 'IND-SOC-002', null);
    expect('rejection_reason' in submitted).toBe(false);
    expect('appeal_available' in submitted).toBe(false);
  });

  it('GET application reads the owner transitions and returns the mapped reason', async () => {
    host({
      ...SIGNED_IN,
      [`GET /v1/applications/${CASE_ID}`]: {
        status: 200,
        body: { application: caseOf('REJECTED') },
      },
      [`GET /v1/applications/${CASE_ID}/working-data`]: {
        status: 200,
        body: { working_data: { data: { applicant_name: 'SAMPLE Person' } } },
      },
      [`GET /v1/applications/${CASE_ID}/issuance`]: { status: 404, body: {} },
      [`GET /v1/applications/${CASE_ID}/transitions`]: {
        status: 200,
        body: {
          transitions: [
            {
              command: 'RECORD_REJECTED',
              reason_code: 'EVIDENCE_NOT_ACCEPTABLE',
              aggregate_version: 6,
            },
          ],
        },
      },
    });
    const res = await read();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { application: Record<string, unknown> };
    expect(body.application).toMatchObject({
      status: 'REJECTED',
      rejection_reason: 'The supporting document you provided could not be accepted.',
      rejection_reason_code: 'EVIDENCE_NOT_ACCEPTABLE',
      appeal_available: false,
    });
  });

  it('GET application still renders when the transition read is refused', async () => {
    host({
      ...SIGNED_IN,
      [`GET /v1/applications/${CASE_ID}`]: {
        status: 200,
        body: { application: caseOf('REJECTED') },
      },
      [`GET /v1/applications/${CASE_ID}/working-data`]: { status: 200, body: {} },
      [`GET /v1/applications/${CASE_ID}/transitions`]: { status: 403, body: {} },
    });
    const res = await read();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { application: Record<string, unknown> };
    expect(body.application['status']).toBe('REJECTED');
    expect('rejection_reason' in body.application).toBe(false);
  });
});

describe('caseTimeline', () => {
  const labels = (status: string, dl = 'NOT_REQUESTED') =>
    caseTimeline({
      status,
      created_at: '2026-11-24T10:00:00.000Z',
      digilocker: { status: dl },
    }).map((s) => s.label);

  it('hides the certificate-issued and DigiLocker steps once rejected', () => {
    expect(labels('REJECTED')).toEqual(['Submitted', 'Fee', 'Not approved']);
    expect(labels('REJECTED')).not.toContain('Certificate issued');
    expect(labels('REJECTED')).not.toContain('Saved to DigiLocker');
  });

  it('keeps all five steps for every non-rejected status', () => {
    for (const status of ['SUBMITTED', 'ACTION_REQUIRED', 'APPROVED', 'ISSUED']) {
      expect(labels(status)).toContain('Certificate issued');
      expect(labels(status)).toContain('Saved to DigiLocker');
      expect(labels(status)).toHaveLength(5);
    }
  });

  it('marks the decision step done for a rejection', () => {
    const decision = caseTimeline({
      status: 'REJECTED',
      digilocker: { status: 'NOT_REQUESTED' },
    })[2];
    expect(decision).toMatchObject({
      label: 'Not approved',
      detail: 'Decision recorded',
      done: true,
    });
  });
});
