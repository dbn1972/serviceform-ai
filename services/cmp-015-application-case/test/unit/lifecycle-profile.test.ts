import { describe, expect, it } from 'vitest';
import {
  CERTIFICATE_LIFECYCLE_PROFILE_V1,
  assertCertificateProfileEquivalentToCompiledMachine,
  defaultLifecycleProfile,
  matricesEqual,
  transitionMatrix,
} from '../../src/domain/lifecycle-profile.js';
import { TRANSITIONS } from '../../src/domain/model.js';

describe('ADR-0009 certificate@1.0.0 equivalence (B9 slice 2)', () => {
  it('matches the compiled TRANSITIONS table byte-for-byte by key matrix', () => {
    expect(() => assertCertificateProfileEquivalentToCompiledMachine()).not.toThrow();
    expect(
      matricesEqual(
        transitionMatrix(CERTIFICATE_LIFECYCLE_PROFILE_V1.transitions),
        transitionMatrix(TRANSITIONS),
      ),
    ).toBe(true);
  });

  it('defaults to certificate@1.0.0 without loading a thirteenth pin', () => {
    const profile = defaultLifecycleProfile();
    expect(profile.document_key).toBe('certificate@1.0.0');
    expect(profile.compiled_machine_equivalent).toBe(true);
    expect(profile.human_decision_commands).toEqual(['RECORD_APPROVED', 'RECORD_REJECTED']);
  });

  it('keeps 17 legal states and does not invent EXPIRED as a CMP-015 state', () => {
    expect(CERTIFICATE_LIFECYCLE_PROFILE_V1.legal_states).toHaveLength(17);
    expect(CERTIFICATE_LIFECYCLE_PROFILE_V1.legal_states).not.toContain('EXPIRED');
    expect(CERTIFICATE_LIFECYCLE_PROFILE_V1.legal_states).not.toContain('RENEWAL_DUE');
  });
});
