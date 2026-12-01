import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DecisionActions } from '../components/review/DecisionActions';
import { deskActionsForView, deskCanRaiseDeficiency } from '../lib/portal/desk';

const SCRUTINY = 'SAMPLE_LAB_SCRUTINY_OFFICER';
const APPROVING = 'SAMPLE_LAB_APPROVING_AUTHORITY';
const CASE_OFFICER = 'SAMPLE_LAB_CASE_OFFICER';

// UAT A13: no APPROVE/REJECT fallback when there is no desk task.
describe('deskActionsForView', () => {
  it('uses the open task role when there is a task', () => {
    expect(deskActionsForView({ taskRoleCode: SCRUTINY })).toEqual(['FORWARD', 'REJECT']);
    expect(deskActionsForView({ taskRoleCode: APPROVING })).toEqual(['APPROVE', 'REJECT']);
    expect(deskActionsForView({ taskRoleCode: SCRUTINY })).not.toContain('APPROVE');
  });

  it('without a task, restores SAMPLE_LAB desk paths (golden CASE_OFFICER + scrutiny/approving)', () => {
    expect(deskActionsForView({})).toEqual([]);
    expect(deskActionsForView({ taskRoleCode: null, sessionRoles: [] })).toEqual([]);
    expect(deskActionsForView({ sessionRoles: [APPROVING] })).toEqual(['APPROVE', 'REJECT']);
    expect(deskActionsForView({ sessionRoles: [CASE_OFFICER] })).toEqual(['APPROVE', 'REJECT']);
    expect(deskActionsForView({ sessionRoles: [SCRUTINY, APPROVING, CASE_OFFICER] })).toEqual([
      'APPROVE',
      'REJECT',
    ]);
    expect(deskActionsForView({ sessionRoles: [SCRUTINY, APPROVING] })).toEqual([
      'FORWARD',
      'APPROVE',
      'REJECT',
    ]);
    expect(deskActionsForView({ sessionRoles: [SCRUTINY] })).toEqual(['FORWARD']);
    expect(deskActionsForView({ sessionRoles: ['STUDIO_DESIGNER'] })).toEqual([]);
  });

  it('never invents Approve/Reject for helpdesk or inspection sessions', () => {
    for (const roles of [[], ['SAMPLE_LAB_HELPDESK_L1'], ['SAMPLE_LAB_INSPECTION_OFFICER']]) {
      expect(deskActionsForView({ sessionRoles: roles })).not.toContain('APPROVE');
      expect(deskActionsForView({ sessionRoles: roles })).not.toContain('REJECT');
    }
  });
});

describe('deskCanRaiseDeficiency', () => {
  it('belongs to the scrutiny and case desks, never the approving desk', () => {
    expect(deskCanRaiseDeficiency({ taskRoleCode: SCRUTINY })).toBe(true);
    expect(deskCanRaiseDeficiency({ taskRoleCode: CASE_OFFICER })).toBe(true);
    expect(deskCanRaiseDeficiency({ taskRoleCode: APPROVING })).toBe(false);
    expect(deskCanRaiseDeficiency({ sessionRoles: [SCRUTINY] })).toBe(true);
    expect(deskCanRaiseDeficiency({ sessionRoles: [APPROVING] })).toBe(false);
    expect(deskCanRaiseDeficiency({})).toBe(false);
  });
});

describe('DecisionActions component', () => {
  const noop = () => undefined;
  const render = (actions: Parameters<typeof deskActionsForView>[0], canRaise: boolean) =>
    renderToStaticMarkup(
      <DecisionActions
        actions={deskActionsForView(actions)}
        canRaise={canRaise}
        busy={false}
        onForward={noop}
        onApprove={noop}
        onReject={noop}
        onRaise={noop}
      />,
    );

  it('scrutiny task: Forward + Raise deficiency, no Approve', () => {
    const html = render({ taskRoleCode: SCRUTINY }, true);
    expect(html).toContain('Forward for approval');
    expect(html).toContain('Raise deficiency');
    expect(html).not.toContain('>Approve<');
  });

  it('approving task: Approve and Reject, no Forward', () => {
    const html = render({ taskRoleCode: APPROVING }, false);
    expect(html).toContain('>Approve<');
    expect(html).toContain('>Reject<');
    expect(html).not.toContain('Forward for approval');
  });

  it('no task and no role: explains why nothing is offered instead of defaulting', () => {
    const html = render({}, false);
    expect(html).not.toContain('<button');
    expect(html).toContain('No desk action is available');
  });

  it('no task, scrutiny session: Forward and Raise only', () => {
    const html = render({ sessionRoles: [SCRUTINY] }, true);
    expect(html).toContain('Forward for approval');
    expect(html).toContain('Raise deficiency');
    expect(html).not.toContain('>Approve<');
    expect(html).not.toContain('>Reject<');
  });

  it('no task, CASE_OFFICER session: Approve (golden DigiLocker SIM path)', () => {
    const html = render({ sessionRoles: [CASE_OFFICER, SCRUTINY, APPROVING] }, true);
    expect(html).toContain('>Approve<');
    expect(html).toContain('>Reject<');
    expect(html).toContain('Raise deficiency');
  });
});
