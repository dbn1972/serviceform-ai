import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  SAMPLE_LAB_REJECT_REASON_CATALOGUE,
  appealCtaAvailable,
  isPublishedRejectReason,
  rejectionFromTransitions,
} from '@serviceform/m10-sample-lab/reject-reason-catalogue';
import { POST as decideRoute } from '../app/api/portal/applications/[id]/route';
import { RejectConfirm } from '../components/review/RejectConfirm';
import { validateRejectRequest } from '../lib/portal/reject-view';
import { API, CASE_ID, SIGNED_IN, browser, caseOf, ctx, platformHost } from './helpers/host';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');

beforeAll(() => {
  process.env['SF_API_BASE_URL'] = API;
});
afterEach(() => vi.unstubAllGlobals());

// UAT A7: reject needs a confirmation + a published reason, stored on the case transition.
describe('SAMPLE_LAB reject-reason catalogue', () => {
  it('is labelled SAMPLE_LAB, not statute, and mirrors the lab fixture', () => {
    const fixture = JSON.parse(
      readFileSync(join(ROOT, 'fixtures/lab/platform/reject-reason-catalogue.json'), 'utf8'),
    ) as {
      environment_label: string;
      statute: boolean;
      reasons: { reason_code: string; label: string }[];
      legacy_reason_codes: string[];
      appeal: { configured: boolean; window_days: number | null };
    };
    expect(SAMPLE_LAB_REJECT_REASON_CATALOGUE.environment_label).toBe('SAMPLE_LAB');
    expect(SAMPLE_LAB_REJECT_REASON_CATALOGUE.statute).toBe(false);
    expect(fixture.environment_label).toBe('SAMPLE_LAB');
    expect(fixture.statute).toBe(false);
    expect(fixture.reasons).toEqual(
      SAMPLE_LAB_REJECT_REASON_CATALOGUE.reasons.map(({ reason_code, label }) => ({
        reason_code,
        label,
      })),
    );
    expect(fixture.legacy_reason_codes).toEqual(
      SAMPLE_LAB_REJECT_REASON_CATALOGUE.legacy_reasons.map((r) => r.reason_code),
    );
    expect(fixture.appeal).toMatchObject({ configured: false, window_days: null });
    for (const reason of SAMPLE_LAB_REJECT_REASON_CATALOGUE.reasons) {
      expect(reason.reason_code).toMatch(/^[A-Z][A-Z0-9_]{1,63}$/);
    }
  });

  it('does not offer the legacy code to officers', () => {
    expect(isPublishedRejectReason('OFFICER_REJECTED')).toBe(false);
    expect(isPublishedRejectReason('EVIDENCE_NOT_ACCEPTABLE')).toBe(true);
  });

  it('offers the appeal CTA only when CMP-028 appeal is configured with a window', () => {
    expect(appealCtaAvailable()).toBe(false);
    const base = SAMPLE_LAB_REJECT_REASON_CATALOGUE.appeal;
    expect(appealCtaAvailable({ ...base, configured: true, window_days: null })).toBe(false);
    expect(appealCtaAvailable({ ...base, configured: false, window_days: 30 })).toBe(false);
    expect(appealCtaAvailable({ ...base, configured: true, window_days: 30 })).toBe(true);
  });

  it('maps the latest RECORD_REJECTED transition to the recorded reason', () => {
    const rejection = rejectionFromTransitions([
      { command: 'SUBMIT', reason_code: null, aggregate_version: 2 },
      { command: 'RECORD_REJECTED', reason_code: 'DETAILS_MISMATCH', aggregate_version: 6 },
    ]);
    expect(rejection).toMatchObject({
      reason_code: 'DETAILS_MISMATCH',
      citizen_message: 'The details in your application do not match your supporting document.',
    });
    expect(rejectionFromTransitions([{ command: 'RECORD_APPROVED' }])).toBeNull();
    expect(
      rejectionFromTransitions([{ command: 'RECORD_REJECTED', aggregate_version: 3 }])?.reason_code,
    ).toBe('OFFICER_REJECTED');
    expect(
      rejectionFromTransitions([
        { command: 'RECORD_REJECTED', reason_code: 'UNLISTED_CODE', aggregate_version: 3 },
      ]),
    ).toMatchObject({ reason_code: 'UNLISTED_CODE', label: 'UNLISTED_CODE' });
  });
});

describe('validateRejectRequest', () => {
  it('requires a published reason and an explicit confirmation', () => {
    expect(validateRejectRequest({ reason_code: undefined, confirmed: true })).toMatchObject({
      ok: false,
    });
    expect(validateRejectRequest({ reason_code: 'MADE_UP', confirmed: true })).toMatchObject({
      ok: false,
    });
    expect(
      validateRejectRequest({ reason_code: 'DETAILS_MISMATCH', confirmed: false }),
    ).toMatchObject({ ok: false });
    expect(
      validateRejectRequest({ reason_code: 'DETAILS_MISMATCH', confirmed: 'true' }),
    ).toMatchObject({ ok: false });
    expect(validateRejectRequest({ reason_code: 'DETAILS_MISMATCH', confirmed: true })).toEqual({
      ok: true,
      reason_code: 'DETAILS_MISMATCH',
    });
  });
});

describe('RejectConfirm component', () => {
  const noop = () => undefined;
  const render = (reasonCode: string, confirmed: boolean) =>
    renderToStaticMarkup(
      <RejectConfirm
        reasonCode={reasonCode}
        confirmed={confirmed}
        busy={false}
        onReasonChange={noop}
        onConfirmChange={noop}
        onSubmit={noop}
        onCancel={noop}
      />,
    );

  it('lists catalogue reasons and disables the confirm button until both are given', () => {
    const empty = render('', false);
    expect(empty).toContain('Reason for rejection');
    expect(empty).toContain('Supporting evidence could not be accepted');
    expect(empty).toMatch(/<button[^>]*disabled[^>]*>Confirm rejection/);
    expect(render('DETAILS_MISMATCH', false)).toMatch(
      /<button[^>]*disabled[^>]*>Confirm rejection/,
    );
    expect(render('', true)).toMatch(/<button[^>]*disabled[^>]*>Confirm rejection/);
    expect(render('DETAILS_MISMATCH', true)).not.toMatch(
      /<button[^>]*disabled[^>]*>Confirm rejection/,
    );
  });

  it('marks the list as sample lab, not statute', () => {
    expect(render('', false)).toContain('not statute');
  });
});

describe('officer decide route — REJECT', () => {
  const reject = (body: Record<string, unknown>) =>
    decideRoute(
      browser('POST', `/api/portal/applications/${CASE_ID}`, { action: 'REJECT', ...body }),
      ctx(CASE_ID),
    );

  it('refuses REJECT with no reason, an unpublished reason, or no confirmation — before any case call', async () => {
    const calls = platformHost({ ...SIGNED_IN });
    for (const body of [
      { confirmed: true },
      { reason_code: 'MADE_UP', confirmed: true },
      { reason_code: 'DETAILS_MISMATCH' },
      { reason_code: 'DETAILS_MISMATCH', confirmed: 'yes' },
    ]) {
      const res = await reject(body);
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error_code: string }).error_code).toBe('SF-SYS-003');
    }
    expect(calls.filter((c) => c.path.includes('/commands'))).toEqual([]);
  });

  it('records RECORD_REJECTED with the chosen reason_code on the case command', async () => {
    const calls = platformHost({
      ...SIGNED_IN,
      [`GET /v1/applications/${CASE_ID}`]: {
        status: 200,
        body: { application: caseOf('DECISION_PENDING') },
      },
      [`POST /v1/applications/${CASE_ID}/commands`]: {
        status: 200,
        body: { application: caseOf('REJECTED', 6) },
      },
      [`GET /v1/applications/${CASE_ID}/working-data`]: {
        status: 200,
        body: { working_data: { data: { applicant_name: 'SAMPLE Person' } } },
      },
      [`GET /v1/applications/${CASE_ID}/transitions`]: {
        status: 200,
        body: {
          transitions: [
            { command: 'RECORD_REJECTED', reason_code: 'DETAILS_MISMATCH', aggregate_version: 6 },
          ],
        },
      },
      'GET /v1/tasks/available?limit=100': { status: 200, body: { items: [] } },
    });
    const res = await reject({ reason_code: 'DETAILS_MISMATCH', confirmed: true });
    expect(res.status).toBe(200);
    const command = calls.find((c) => c.method === 'POST' && c.path.endsWith('/commands'));
    expect(command?.body).toMatchObject({
      command: 'RECORD_REJECTED',
      reason_code: 'DETAILS_MISMATCH',
      decision: { decision_maker: 'HUMAN' },
    });
    const body = (await res.json()) as { application: Record<string, unknown> };
    expect(body.application).toMatchObject({
      status: 'REJECTED',
      rejection_reason_code: 'DETAILS_MISMATCH',
      rejection_reason: 'Application details do not match the evidence',
    });
  });
});
