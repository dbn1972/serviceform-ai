import { describe, expect, it } from 'vitest';
import {
  isFourEyesOverrideRequired,
  isPublishedOverrideReason,
  overrideReasonOptions,
} from '../lib/portal/four-eyes-view';

describe('C1 four-eyes override view helpers', () => {
  it('exposes SAMPLE_LAB catalogue override reasons including SOLE_ELIGIBLE_OFFICER', () => {
    const codes = overrideReasonOptions().map((o) => o.value);
    expect(codes).toContain('SOLE_ELIGIBLE_OFFICER');
    expect(isPublishedOverrideReason('SOLE_ELIGIBLE_OFFICER')).toBe(true);
    expect(isPublishedOverrideReason('NOT_A_REASON')).toBe(false);
  });

  it('detects FOUR_EYES_OVERRIDE_REQUIRED from platform error details', () => {
    expect(
      isFourEyesOverrideRequired({
        error_code: 'SF-AUTH-002',
        details: [{ code: 'FOUR_EYES_OVERRIDE_REQUIRED', pointer: '/override_reason_code' }],
      }),
    ).toBe(true);
    expect(
      isFourEyesOverrideRequired({
        error_code: 'SF-AUTH-002',
        details: [{ code: 'SOME_OTHER' }],
      }),
    ).toBe(false);
    expect(isFourEyesOverrideRequired({ error_code: 'SF-APP-001', details: [] })).toBe(false);
  });
});
