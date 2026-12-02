import { describe, expect, it } from 'vitest';
import { findDuplicateApplication } from '../lib/portal/duplicates';

const A = '11111111-2222-4333-8444-555555555555';
const B = '66666666-7777-4888-8999-000000000000';

// UAT A19d / decision C8 ACCEPTED: warn on issued; block in-progress.
describe('duplicate application warning', () => {
  it('warns when a certificate for the same service was already issued', () => {
    const w = findDuplicateApplication(
      [{ id: A, catalogue_id: 'IND-SOC-002', status: 'ISSUED' }],
      'IND-SOC-002',
    );
    expect(w?.kind).toBe('ISSUED');
    expect(w?.blocks_submit).toBe(false);
    expect(w?.action.href).toBe(`/certificates/${A}`);
    expect(w?.message).toMatch(/can still apply again/);
  });

  it('prefers the issued one and blocks in-progress cases', () => {
    const apps = [
      { id: B, catalogue_id: 'IND-SOC-002', status: 'SUBMITTED' },
      { id: A, catalogue_id: 'IND-SOC-002', status: 'ISSUED' },
    ];
    expect(findDuplicateApplication(apps, 'IND-SOC-002')?.application_id).toBe(A);
    const open = findDuplicateApplication(apps.slice(0, 1), 'IND-SOC-002');
    expect(open?.kind).toBe('IN_PROGRESS');
    expect(open?.blocks_submit).toBe(true);
  });

  it('does not warn for other services, drafts, rejected or withdrawn cases', () => {
    expect(
      findDuplicateApplication(
        [{ id: A, catalogue_id: 'IND-SOC-003', status: 'ISSUED' }],
        'IND-SOC-002',
      ),
    ).toBeNull();
    for (const status of ['DRAFT', 'REJECTED', 'WITHDRAWN', 'CLOSED']) {
      expect(
        findDuplicateApplication([{ id: A, catalogue_id: 'IND-SOC-002', status }], 'IND-SOC-002'),
      ).toBeNull();
    }
  });
});
