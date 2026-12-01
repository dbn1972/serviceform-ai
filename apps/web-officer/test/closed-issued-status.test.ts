import { describe, expect, it } from 'vitest';
import { workbenchStatus } from '../lib/portal/cases';

// A5: the host closes an issued case (ISSUED -> CLOSED) so the Temporal workflow completes.
describe('officer status of an issued-then-closed case', () => {
  const issued = { credential: { credential_id: 'c1', lifecycle_status: 'ISSUED' } };

  it('stays ISSUED while the issued credential is projected', () => {
    expect(workbenchStatus('CLOSED', issued)).toBe('ISSUED');
  });

  it('is plain CLOSED without an issued credential (e.g. rejected then closed)', () => {
    expect(workbenchStatus('CLOSED')).toBe('CLOSED');
    expect(workbenchStatus('CLOSED', { credential: null })).toBe('CLOSED');
  });

  it('leaves every other state unchanged', () => {
    expect(workbenchStatus('ISSUED', issued)).toBe('ISSUED');
    expect(workbenchStatus('REJECTED')).toBe('REJECTED');
    expect(workbenchStatus('UNDER_SCRUTINY', issued)).toBe('SUBMITTED');
  });
});
