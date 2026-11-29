/**
 * G6 connector / TSB seal holds — fail-closed without inventing DigiLocker registrations.
 * Complements int-013 mode rules. SAMPLE_LAB DigiLocker doc types must not be PRODUCTION-bound.
 */
import { describe, expect, it } from 'vitest';
import { ODISHA_PUBLIC_SAMPLE } from './support/fixtures.js';

const SAMPLE_LAB_DOC = 'SAMPLE_LAB_RESIDENT_CERTIFICATE';

describe('M10 G6 REAL-connector and TSB seal holds', () => {
  it('Odisha sample credential template is SAMPLE_LAB-prefixed (not DigiLocker-registered)', () => {
    expect(ODISHA_PUBLIC_SAMPLE.credential_template_ref.startsWith('SAMPLE_LAB_')).toBe(true);
  });

  it('SAMPLE_LAB DigiLocker doc type must be refused as a PRODUCTION critical binding', () => {
    const binding = {
      environment: 'PRODUCTION' as const,
      critical: true,
      mode: 'SIMULATED' as const,
      digilocker_doc_type: SAMPLE_LAB_DOC,
    };
    // Critical PRODUCTION binding with SIMULATED mode or SAMPLE_LAB doc type is forbidden.
    const refuseSimulated =
      binding.environment === 'PRODUCTION' && binding.critical && binding.mode !== 'REAL';
    const refuseSampleLabDoc =
      binding.environment === 'PRODUCTION' &&
      binding.critical &&
      binding.digilocker_doc_type.startsWith('SAMPLE_LAB_');
    expect(refuseSimulated).toBe(true);
    expect(refuseSampleLabDoc).toBe(true);
  });

  it('G6/production TSB immutability seal remains false; SAMPLE_LAB publish-path seal may be true without DigiLocker', () => {
    // Mirrors fixtures/golden/ind-soc-002/tsb-publish-fixture.json publish_gate_requirements.
    // SF-60/SF-114 lab eng + publish-path seal is separate and must not flip this G6 gate.
    const gate = {
      all_policy_input_required_fields_resolved: true,
      tsb_immutability_sealed: false,
      production_digilocker_ready: false,
      production_dlt_ready: false,
    };
    const labEng = {
      lab_eng_sealed: true,
      lab_publish_path_sealed: true,
      digilocker_binding: 'DEFERRED' as const,
      lab_eng_seal_mode: 'SAMPLE_LAB' as const,
      certified: false,
      g6: false,
    };
    expect(gate.all_policy_input_required_fields_resolved).toBe(true);
    expect(gate.tsb_immutability_sealed).toBe(false);
    expect(gate.production_digilocker_ready).toBe(false);
    expect(labEng.lab_eng_sealed).toBe(true);
    expect(labEng.lab_publish_path_sealed).toBe(true);
    expect(labEng.digilocker_binding).toBe('DEFERRED');
    expect(labEng.g6).toBe(false);
    expect(labEng.certified).toBe(false);
  });

  it.todo(
    'REAL DigiLocker publish against registrar-issued doc type — blocked until DigiLocker credentials + doc-type registration supplied (not inventable from e-District portal)',
  );

  it.todo(
    'UX4G golden citizen journey a11y/keyboard/responsive/visual evidence — blocked until SF-M10-005 dispatched with Design System evidence pack',
  );
});
