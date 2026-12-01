import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GET as evidenceBytesRoute } from '../app/api/portal/applications/[id]/evidence/[documentId]/route';
import { GET as evidenceListRoute } from '../app/api/portal/applications/[id]/evidence/route';
import { GET as ruleOutcomeRoute } from '../app/api/portal/applications/[id]/rule-outcome/route';
import { EvidenceViewer, type EvidenceListItem } from '../components/review/EvidenceViewer';
import { RuleOutcomeCard } from '../components/review/RuleOutcomeCard';
import { SubmittedAnswers } from '../components/review/SubmittedAnswers';
import { submittedAnswerRows } from '../lib/portal/answers-view';
import { toWorkbenchApplication } from '../lib/portal/cases';
import { EVIDENCE_VIEW_SOURCE, evidenceViewHeaders } from '../lib/portal/evidence-headers';
import { evidenceCandidates, inlineViewKind } from '../lib/portal/evidence-view';
import { RULE_ADVISORY_LABEL, ruleOutcomeView } from '../lib/portal/rule-view';
import {
  API,
  CASE_ID,
  DOC_ID,
  SIGNED_IN,
  browser,
  caseOf,
  ctx,
  ctxWithDocument,
  platformHost,
  type Reply,
} from './helpers/host';

const RESUBMIT_DOC = '33333333-4444-4555-8666-777777777777';
const FOREIGN_DOC = '44444444-5555-4666-8777-888888888888';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

beforeAll(() => {
  process.env['SF_API_BASE_URL'] = API;
  process.env['SF_ENVIRONMENT'] = 'LOCAL';
});
afterEach(() => vi.unstubAllGlobals());

const ANSWERS = {
  applicant_name: 'SAMPLE Asha Rao',
  applicant_dob: '1990-04-12',
  applicant_gender: 'FEMALE',
  applicant_mobile: '9876543210',
  applicant_aadhaar_last4: '1234',
  residence_address: {
    house_no_or_name: '12 Lake View',
    locality: 'Ward 4',
    district: 'Khordha',
    state_code: 'OD',
    pincode: '751001',
  },
  residence_duration_months: 36,
  purpose_of_certificate: 'School admission',
  evidence_type: 'ELECTRICITY_BILL',
  evidence_file_name: DOC_ID,
  extra_declaration: true,
};

// UAT A6: all submitted answers incl. DOB.
describe('submitted answers', () => {
  it('lists every answer including date of birth, gender, address and unknown extra fields', () => {
    const rows = submittedAnswerRows(ANSWERS);
    const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
    expect(byKey['applicant_dob']).toEqual({
      key: 'applicant_dob',
      label: 'Date of birth',
      value: '1990-04-12',
    });
    expect(byKey['applicant_gender']?.value).toBe('Female');
    expect(byKey['residence_address']?.value).toBe('12 Lake View, Ward 4, Khordha, OD 751001');
    expect(byKey['residence_duration_months']?.value).toBe('36 months');
    expect(byKey['extra_declaration']).toMatchObject({ label: 'Extra declaration', value: 'Yes' });
    expect(rows.slice(0, 3).map((r) => r.key)).toEqual([
      'applicant_name',
      'applicant_dob',
      'applicant_gender',
    ]);
  });

  it('shows a dash for missing known fields rather than hiding them', () => {
    const rows = submittedAnswerRows({});
    expect(rows.find((r) => r.key === 'applicant_dob')?.value).toBe('—');
  });

  it('renders in the review card', () => {
    const html = renderToStaticMarkup(<SubmittedAnswers answers={ANSWERS} />);
    expect(html).toContain('Date of birth');
    expect(html).toContain('1990-04-12');
    expect(html).toContain('Submitted answers');
  });

  it('workbench projection carries the full working data as `answers`', () => {
    const view = toWorkbenchApplication(caseOf('SUBMITTED') as never, ANSWERS);
    expect(view.answers).toEqual(ANSWERS);
  });
});

describe('evidence helpers', () => {
  it('chooses inline kinds for PDF/PNG/JPEG only', () => {
    expect(inlineViewKind('application/pdf')).toBe('pdf');
    expect(inlineViewKind('image/png')).toBe('image');
    expect(inlineViewKind('image/jpeg; charset=binary')).toBe('image');
    expect(inlineViewKind('text/html')).toBeNull();
    expect(inlineViewKind('image/svg+xml')).toBeNull();
    expect(inlineViewKind(null)).toBeNull();
  });

  it('lists submitted evidence first, then citizen deficiency re-uploads, de-duplicated', () => {
    expect(
      evidenceCandidates({
        evidenceFileName: DOC_ID,
        deficiencies: [
          {
            deficiency_id: 'd1',
            evidence: [
              { evidence_ref: RESUBMIT_DOC, kind_code: 'CITIZEN_UPLOAD' },
              { evidence_ref: FOREIGN_DOC, kind_code: 'NOTICE_ATTACHMENT' },
              { evidence_ref: DOC_ID, kind_code: 'CITIZEN_UPLOAD' },
              { evidence_ref: 'not-a-uuid', kind_code: 'CITIZEN_UPLOAD' },
            ],
          },
        ],
      }),
    ).toEqual([
      { document_id: DOC_ID, source: 'SUBMISSION' },
      { document_id: RESUBMIT_DOC, source: 'DEFICIENCY_RESPONSE', deficiency_id: 'd1' },
    ]);
    expect(evidenceCandidates({ evidenceFileName: 'report.pdf', deficiencies: [] })).toEqual([]);
  });
});

describe('EvidenceViewer component', () => {
  const viewPath = (doc: string) => `/api/portal/applications/${CASE_ID}/evidence/${doc}`;
  const pdfItem: EvidenceListItem = {
    document_id: DOC_ID,
    source: 'SUBMISSION',
    label: 'Submitted evidence',
    content_type: 'application/pdf',
    technically_accepted: true,
    view_path: viewPath(DOC_ID),
  };
  const pngItem: EvidenceListItem = {
    document_id: RESUBMIT_DOC,
    source: 'DEFICIENCY_RESPONSE',
    label: 'Deficiency re-upload',
    deficiency_id: 'd1',
    content_type: 'image/png',
    technically_accepted: true,
    view_path: viewPath(RESUBMIT_DOC),
  };
  const unscannedItem: EvidenceListItem = {
    document_id: FOREIGN_DOC,
    source: 'DEFICIENCY_RESPONSE',
    label: 'Deficiency re-upload',
    content_type: 'application/pdf',
    technically_accepted: false,
    view_path: viewPath(FOREIGN_DOC),
  };
  const items = [pdfItem, pngItem, unscannedItem];

  it('embeds PDFs in an iframe and images inline, including the deficiency re-upload', () => {
    const html = renderToStaticMarkup(<EvidenceViewer items={items} loaded />);
    expect(html).toContain(`<iframe class="sf-evidence-frame" src="${pdfItem.view_path}"`);
    expect(html).toContain(`<img class="sf-evidence-frame" src="${pngItem.view_path}"`);
    expect(html).toContain('Re-upload after deficiency');
    expect(html).toContain('Submitted with application');
    expect(html).toContain('Technical check only');
  });

  it('does not embed a document that is not technically accepted', () => {
    const html = renderToStaticMarkup(<EvidenceViewer items={items} loaded />);
    expect(html).not.toContain(unscannedItem.view_path);
    expect(html).toContain('Not available to view');
  });

  it('handles loading and empty states', () => {
    expect(renderToStaticMarkup(<EvidenceViewer items={[]} loaded={false} />)).toContain(
      'Loading evidence',
    );
    expect(renderToStaticMarkup(<EvidenceViewer items={[]} loaded />)).toContain(
      'No uploaded evidence',
    );
  });
});

describe('evidence response headers', () => {
  it('allows same-origin framing for the evidence path only', () => {
    const headers = Object.fromEntries(evidenceViewHeaders().map((h) => [h.key, h.value]));
    expect(EVIDENCE_VIEW_SOURCE).toBe('/api/portal/applications/:id/evidence/:documentId');
    expect(headers['X-Frame-Options']).toBe('SAMEORIGIN');
    expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'self'");
    expect(headers['Content-Security-Policy']).toContain("default-src 'none'");
    expect(headers['Content-Security-Policy']).not.toContain('script-src');
  });
});

describe('evidence routes', () => {
  const application = { status: 200, body: { application: caseOf('UNDER_SCRUTINY') } } as Reply;
  const workingData = {
    status: 200,
    body: { working_data: { data: { evidence_file_name: DOC_ID } } },
  } as Reply;
  const deficiencies = {
    status: 200,
    body: {
      deficiencies: [
        {
          deficiency_id: 'd1',
          evidence: [{ evidence_ref: RESUBMIT_DOC, kind_code: 'CITIZEN_UPLOAD' }],
        },
      ],
    },
  } as Reply;
  const meta = (id: string, type: string, extra: Record<string, unknown> = {}): Reply => ({
    status: 200,
    body: {
      document_id: id,
      status: 'AVAILABLE',
      technically_accepted: true,
      content_type: type,
      application_ref: CASE_ID,
      ...extra,
    },
  });
  const base = (): Record<string, Reply> => ({
    ...SIGNED_IN,
    [`GET /v1/applications/${CASE_ID}`]: application,
    [`GET /v1/applications/${CASE_ID}/working-data`]: workingData,
    [`GET /v1/applications/${CASE_ID}/deficiencies`]: deficiencies,
    [`GET /v1/documents/${DOC_ID}`]: meta(DOC_ID, 'application/pdf'),
    [`GET /v1/documents/${RESUBMIT_DOC}`]: meta(RESUBMIT_DOC, 'image/png'),
  });
  const bytesReq = (id: string, doc: string) =>
    evidenceBytesRoute(
      browser('GET', `/api/portal/applications/${id}/evidence/${doc}`),
      ctxWithDocument(id, doc),
    );

  it('lists submission and deficiency re-upload evidence with view paths', async () => {
    platformHost(base());
    const res = await evidenceListRoute(
      browser('GET', `/api/portal/applications/${CASE_ID}/evidence`),
      ctx(CASE_ID),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      items: { document_id: string; source: string; view_path: string }[];
    };
    expect(body.items.map((i) => [i.document_id, i.source])).toEqual([
      [DOC_ID, 'SUBMISSION'],
      [RESUBMIT_DOC, 'DEFICIENCY_RESPONSE'],
    ]);
    expect(body.items[0]?.view_path).toBe(`/api/portal/applications/${CASE_ID}/evidence/${DOC_ID}`);
  });

  it('streams a referenced document inline with nosniff and no caching', async () => {
    platformHost({
      ...base(),
      [`GET /v1/simulated/document-reads/${RESUBMIT_DOC}`]: {
        status: 200,
        raw: PNG,
        headers: { 'content-type': 'image/png' },
      },
    });
    const res = await bytesReq(CASE_ID, RESUBMIT_DOC);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/png');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.get('content-disposition')).toContain('inline');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(PNG);
  });

  it('refuses a document the case does not reference (no cross-case reads)', async () => {
    const calls = platformHost({
      ...base(),
      [`GET /v1/documents/${FOREIGN_DOC}`]: meta(FOREIGN_DOC, 'image/png'),
      [`GET /v1/simulated/document-reads/${FOREIGN_DOC}`]: { status: 200, raw: PNG },
    });
    const res = await bytesReq(CASE_ID, FOREIGN_DOC);
    expect(res.status).toBe(404);
    expect(calls.some((c) => c.path.includes('document-reads'))).toBe(false);
  });

  it('refuses a document bound to another application or of a non-viewable type', async () => {
    platformHost({
      ...base(),
      [`GET /v1/documents/${DOC_ID}`]: meta(DOC_ID, 'application/pdf', {
        application_ref: '99999999-0000-4000-8000-000000000000',
      }),
      [`GET /v1/documents/${RESUBMIT_DOC}`]: meta(RESUBMIT_DOC, 'text/html'),
    });
    expect((await bytesReq(CASE_ID, DOC_ID)).status).toBe(404);
    expect((await bytesReq(CASE_ID, RESUBMIT_DOC)).status).toBe(404);
  });

  it('requires an officer session and a readable case', async () => {
    platformHost({ 'GET /v1/identity/me': { status: 401, body: {} } });
    expect((await bytesReq(CASE_ID, DOC_ID)).status).toBe(401);
    platformHost({
      ...base(),
      [`GET /v1/applications/${CASE_ID}`]: { status: 404, body: { error_code: 'SF-SYS-002' } },
    });
    expect((await bytesReq(CASE_ID, DOC_ID)).status).toBe(404);
    expect((await bytesReq('not-a-uuid', DOC_ID)).status).toBe(404);
  });
});

// UAT A6: indicative rule outcome with reason codes, labelled advisory.
describe('rule outcome', () => {
  it('view never reads as a decision and carries reason codes', () => {
    const view = ruleOutcomeView({
      available: true,
      advisory: true,
      outcome: 'ELIGIBLE_INDICATIVE',
      reason_codes: ['RESIDENCE_MONTHS_MET', 'ADDRESS_PRESENT'],
    });
    expect(view.outcome_label).toBe('Eligible indicative');
    expect(view.reasons.map((r) => r.code)).toEqual(['RESIDENCE_MONTHS_MET', 'ADDRESS_PRESENT']);
    expect(view.advisory).toBe(true);
    expect(ruleOutcomeView(null)).toMatchObject({ available: false, outcome_label: null });
    expect(
      ruleOutcomeView({ available: false, advisory: true, outcome: null, reason_codes: [] }).note,
    ).toContain('No indicative outcome');
  });

  it('card is labelled advisory and states it is not a decision', () => {
    const html = renderToStaticMarkup(
      <RuleOutcomeCard
        outcome={{
          available: true,
          advisory: true,
          outcome: 'REFER_TO_OFFICER',
          reason_codes: ['DURATION_SHORT'],
        }}
      />,
    );
    expect(html).toContain(RULE_ADVISORY_LABEL);
    expect(html).toContain('Advisory');
    expect(html).toContain('DURATION_SHORT');
    expect(html).toContain('Not a decision');
  });

  it('BFF forces the advisory label and passes reason codes through', async () => {
    platformHost({
      ...SIGNED_IN,
      [`GET /v1/applications/${CASE_ID}/rule-outcome`]: {
        status: 200,
        body: {
          available: true,
          outcome: 'REFER_TO_OFFICER',
          reason_codes: ['DURATION_SHORT', 7],
          advisory: false,
          rule_pack_id: 'lab.pack',
        },
      },
    });
    const res = await ruleOutcomeRoute(
      browser('GET', `/api/portal/applications/${CASE_ID}/rule-outcome`),
      ctx(CASE_ID),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      available: true,
      advisory: true,
      outcome: 'REFER_TO_OFFICER',
      reason_codes: ['DURATION_SHORT'],
    });
  });

  it('relays platform refusals and requires a session', async () => {
    platformHost({
      ...SIGNED_IN,
      [`GET /v1/applications/${CASE_ID}/rule-outcome`]: {
        status: 403,
        body: { error_code: 'SF-AUTH-002' },
      },
    });
    const refused = await ruleOutcomeRoute(
      browser('GET', `/api/portal/applications/${CASE_ID}/rule-outcome`),
      ctx(CASE_ID),
    );
    expect(refused.status).toBe(403);
    platformHost({ 'GET /v1/identity/me': { status: 401, body: {} } });
    const anon = await ruleOutcomeRoute(
      browser('GET', `/api/portal/applications/${CASE_ID}/rule-outcome`),
      ctx(CASE_ID),
    );
    expect(anon.status).toBe(401);
  });
});
