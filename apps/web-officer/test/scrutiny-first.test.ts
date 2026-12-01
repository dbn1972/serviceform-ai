import { describe, expect, it } from 'vitest';
import { deskActionsForRole, stillWithScrutinyNotice } from '../lib/portal/desk';

describe('C2 scrutiny-first desk behaviour', () => {
  it('case desk can forward then approve (no single-click skip of scrutiny)', () => {
    expect(deskActionsForRole('SAMPLE_LAB_CASE_OFFICER')).toEqual([
      'FORWARD',
      'APPROVE',
      'REJECT',
    ]);
  });

  it('shows a plain-language notice for the approving desk before DECISION_PENDING', () => {
    expect(
      stillWithScrutinyNotice({
        platformState: 'UNDER_SCRUTINY',
        sessionRoles: ['SAMPLE_LAB_APPROVING_AUTHORITY'],
      }),
    ).toMatch(/still with scrutiny/i);
    expect(
      stillWithScrutinyNotice({
        platformState: 'DECISION_PENDING',
        sessionRoles: ['SAMPLE_LAB_APPROVING_AUTHORITY'],
      }),
    ).toBeNull();
    expect(
      stillWithScrutinyNotice({
        platformState: 'UNDER_SCRUTINY',
        sessionRoles: ['SAMPLE_LAB_SCRUTINY_OFFICER'],
      }),
    ).toBeNull();
  });
});
