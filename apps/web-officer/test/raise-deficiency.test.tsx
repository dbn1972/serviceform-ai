import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  SAMPLE_LAB_DEFICIENCY_CATALOGUE,
  OFFICER_NOTE_MAX_BYTES,
  baseInstructionRef,
  instructionRefWithOfficerNote,
  officerNoteFromInstructionRef,
} from '@serviceform/m10-sample-lab/deficiency-catalogue';
import { POST as deficiencyRoute } from '../app/api/portal/applications/[id]/deficiencies/route';
import { RaiseDeficiencyForm } from '../components/review/RaiseDeficiencyForm';
import { auditTrailDepth, type CaseTransitionView } from '../lib/portal/audit-view';
import { buildRaisePayload, defaultItemTicks } from '../lib/portal/deficiency-view';
import { API, CASE_ID, SIGNED_IN, browser, caseOf, ctx, platformHost } from './helpers/host';

const catalogue = SAMPLE_LAB_DEFICIENCY_CATALOGUE;
const firstInstructionRef = 'ref:sample-lab:deficiency:clarify-evidence';

beforeAll(() => {
  process.env['SF_API_BASE_URL'] = API;
});
afterEach(() => vi.unstubAllGlobals());

function transition(command: string, version: number): CaseTransitionView {
  return {
    transition_id: `t-${version}`,
    application_id: CASE_ID,
    command,
    from_state: null,
    to_state: 'X',
    transition_key: null,
    transition_class: null,
    aggregate_version: version,
    authz_policy_revision: 'r',
    correlation_id: 'c',
    actor_type: 'OFFICER',
    reason_code: null,
    occurred_at: '2026-11-24T10:00:00.000Z',
  };
}

// UAT A14: payload equals the visible ticks; officer note; loop counter = RAISE_DEFICIENCY only.
describe('buildRaisePayload', () => {
  it('sends exactly the ticked items, in catalogue order, never hidden defaults', () => {
    const defaults = defaultItemTicks(catalogue, 'MISSING_PROOF');
    expect(defaults).toEqual(['ELECTRICITY_BILL', 'EPIC_OR_AADHAAR', 'RATION_CARD']);
    const result = buildRaisePayload({
      catalogue,
      reasonCode: 'MISSING_PROOF',
      ticked: ['RATION_CARD', 'ELECTRICITY_BILL'],
    });
    expect(result).toEqual({
      ok: true,
      payload: {
        action: 'RAISE',
        reason_code: 'MISSING_PROOF',
        item_codes: ['ELECTRICITY_BILL', 'RATION_CARD'],
      },
    });
  });

  it('drops ticks that are not visible catalogue items and refuses an empty selection', () => {
    expect(
      buildRaisePayload({
        catalogue,
        reasonCode: 'MISSING_PROOF',
        ticked: ['NOT_A_CATALOGUE_ITEM'],
      }),
    ).toMatchObject({ ok: false });
    expect(buildRaisePayload({ catalogue, reasonCode: 'MISSING_PROOF', ticked: [] })).toMatchObject(
      {
        ok: false,
      },
    );
    expect(
      buildRaisePayload({ catalogue, reasonCode: 'NOPE', ticked: ['ROR_COPY'] }),
    ).toMatchObject({
      ok: false,
    });
  });

  it('carries a trimmed optional note and refuses an over-long one', () => {
    const ok = buildRaisePayload({
      catalogue,
      reasonCode: 'ADDRESS_MISMATCH',
      ticked: ['LEASE_AGREEMENT'],
      note: '  Please upload the signed page  ',
    });
    expect(ok).toMatchObject({ ok: true, payload: { note: 'Please upload the signed page' } });
    const blank = buildRaisePayload({
      catalogue,
      reasonCode: 'ADDRESS_MISMATCH',
      ticked: ['LEASE_AGREEMENT'],
      note: '   ',
    });
    expect(blank.ok && 'note' in blank.payload).toBe(false);
    expect(
      buildRaisePayload({
        catalogue,
        reasonCode: 'ADDRESS_MISMATCH',
        ticked: ['LEASE_AGREEMENT'],
        note: 'x'.repeat(OFFICER_NOTE_MAX_BYTES + 1),
      }),
    ).toMatchObject({ ok: false });
  });
});

describe('RaiseDeficiencyForm component', () => {
  const noop = () => undefined;
  const render = (itemCodes: string[]) =>
    renderToStaticMarkup(
      <RaiseDeficiencyForm
        catalogue={catalogue}
        reasonCode="MISSING_PROOF"
        itemCodes={itemCodes}
        note=""
        busy={false}
        onReasonChange={noop}
        onToggleItem={noop}
        onNoteChange={noop}
        onSubmit={noop}
        onCancel={noop}
      />,
    );

  it('shows pre-ticked defaults as real, checked, enabled checkboxes with a suggestion label', () => {
    const html = render(defaultItemTicks(catalogue, 'MISSING_PROOF'));
    const boxes = html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
    expect(boxes).toHaveLength(catalogue.item_codes.length);
    expect(boxes.filter((b) => b.includes('checked=""'))).toHaveLength(3);
    expect(boxes.every((b) => !b.includes('disabled'))).toBe(true);
    expect(html).toContain('Suggested for this reason');
    expect(html).toContain('Note to the citizen');
  });

  it('shows a plain notice description and keeps the ref code under Technical details (A16)', () => {
    const html = render(defaultItemTicks(catalogue, 'MISSING_PROOF'));
    const visible = html.replace(/<details[\s\S]*<\/details>/, '');
    expect(visible).toContain('Standard notice: ask the citizen to clarify or replace');
    expect(visible).not.toContain(firstInstructionRef);
    expect(visible).not.toContain('Instruction reference');
    expect(html).toContain('Technical details');
    expect(html).toContain(firstInstructionRef);
  });

  it('renders an unticked default as unticked', () => {
    const html = render(['ELECTRICITY_BILL']);
    const boxes = html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
    expect(boxes.filter((b) => b.includes('checked=""'))).toHaveLength(1);
  });
});

describe('officer note carried on the notice', () => {
  it('round-trips plain text and leaves the published ref untouched when empty', () => {
    const base = firstInstructionRef;
    expect(instructionRefWithOfficerNote(base, undefined)).toBe(base);
    expect(instructionRefWithOfficerNote(base, '   ')).toBe(base);
    const withNote = instructionRefWithOfficerNote(base, 'Upload page 2 — पूरा पृष्ठ');
    expect(catalogue.reasons.find((r) => r.reason_code === 'MISSING_PROOF')?.instruction_ref).toBe(
      firstInstructionRef,
    );
    expect(withNote.length).toBeLessThanOrEqual(200);
    expect(withNote).toMatch(/^[A-Za-z0-9_.:-]{1,200}$/);
    expect(baseInstructionRef(withNote)).toBe(base);
    expect(officerNoteFromInstructionRef(withNote)).toBe('Upload page 2 — पूरा पृष्ठ');
    expect(officerNoteFromInstructionRef(base)).toBeNull();
    expect(officerNoteFromInstructionRef(`${base}:note:***not-base64***`)).toBeNull();
  });
});

describe('deficiency loop counter', () => {
  it('counts RAISE_DEFICIENCY transitions only', () => {
    const one = auditTrailDepth([
      transition('SUBMIT', 1),
      transition('RAISE_DEFICIENCY', 2),
      transition('RECORD_CITIZEN_RESPONSE', 3),
      transition('CLOSE_DEFICIENCY', 4),
    ]);
    expect(one.deficiency_loops).toBe(1);
    expect(one.deficiency_loop_events).toBe(3);
    const two = auditTrailDepth([
      transition('RAISE_DEFICIENCY', 2),
      transition('RECORD_CITIZEN_RESPONSE', 3),
      transition('RAISE_DEFICIENCY', 5),
    ]);
    expect(two.deficiency_loops).toBe(2);
    expect(auditTrailDepth([transition('RECORD_CITIZEN_RESPONSE', 3)]).deficiency_loops).toBe(0);
  });
});

describe('officer deficiency route — RAISE', () => {
  const raise = (body: Record<string, unknown>) =>
    deficiencyRoute(
      browser('POST', `/api/portal/applications/${CASE_ID}/deficiencies`, {
        action: 'RAISE',
        reason_code: 'MISSING_PROOF',
        ...body,
      }),
      ctx(CASE_ID),
    );

  function host() {
    return platformHost({
      ...SIGNED_IN,
      [`GET /v1/applications/${CASE_ID}`]: {
        status: 200,
        body: { application: caseOf('UNDER_SCRUTINY') },
      },
      'POST /v1/deficiencies': { status: 201, body: { deficiency_id: 'd1', items: [] } },
      [`GET /v1/applications/${CASE_ID}/working-data`]: { status: 200, body: {} },
    });
  }

  it('refuses an empty item list instead of silently applying hidden defaults', async () => {
    const calls = host();
    const res = await raise({ item_codes: [] });
    expect(res.status).toBe(400);
    expect(calls.some((c) => c.path === '/v1/deficiencies')).toBe(false);
  });

  it('opens the notice with exactly the posted items and the note on the instruction ref', async () => {
    const calls = host();
    const res = await raise({ item_codes: ['RATION_CARD'], note: 'Need a clearer scan' });
    expect(res.status).toBe(201);
    const open = calls.find((c) => c.path === '/v1/deficiencies');
    const body = open?.body as { items: { item_code: string }[]; instruction_ref: string };
    expect(body.items.map((i) => i.item_code)).toEqual(['RATION_CARD']);
    expect(officerNoteFromInstructionRef(body.instruction_ref)).toBe('Need a clearer scan');
    expect(baseInstructionRef(body.instruction_ref)).toBe(firstInstructionRef);
  });

  it('rejects an over-long or control-character note', async () => {
    host();
    expect((await raise({ item_codes: ['RATION_CARD'], note: 'x'.repeat(200) })).status).toBe(400);
    expect((await raise({ item_codes: ['RATION_CARD'], note: 'a\u0000b' })).status).toBe(400);
  });
});
