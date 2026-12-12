import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CERTIFICATE_PROFILE_REF,
  LICENCE_PROFILE_REF,
  SAMPLE_LAB_LIFECYCLE_CATALOGUE,
  SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE,
  assertRenewalIsNewLinkedCase,
  licenceExpiryConfigured,
  lifecycleBindingForCatalogue,
  lifecycleProfileForCatalogue,
} from '../src/lifecycle-profiles.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');

describe('C7 / ADR-0009 SAMPLE_LAB lifecycle profiles', () => {
  it('ships licence@1.0.0 with renewal = NEW_LINKED_CASE and null expiry windows', () => {
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.document_key).toBe(LICENCE_PROFILE_REF);
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.case_machine_ref).toBe(CERTIFICATE_PROFILE_REF);
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.statute).toBe(false);
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.certified).toBe(false);
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.g6).toBe(false);
    expect(() => assertRenewalIsNewLinkedCase()).not.toThrow();
    expect(licenceExpiryConfigured(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE)).toBe(false);
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.expiry.enforcement).toBe('NONE');
  });

  it('binds Trade Licence and Factory Licence to licence@1.0.0; Residence stays certificate', () => {
    expect(lifecycleProfileForCatalogue('IND-SOC-002').document_key).toBe(CERTIFICATE_PROFILE_REF);
    expect(lifecycleProfileForCatalogue('IND-BTP-001').document_key).toBe(LICENCE_PROFILE_REF);
    expect(lifecycleProfileForCatalogue('IND-LAB-019').document_key).toBe(LICENCE_PROFILE_REF);
    expect(lifecycleBindingForCatalogue('IND-ULB-007')).toBeNull();
  });

  it('fixture mirrors the TypeScript catalogue', () => {
    const fixture = JSON.parse(
      readFileSync(join(ROOT, 'fixtures/lab/platform/lifecycle-profiles.json'), 'utf8'),
    ) as {
      certified: boolean;
      g6: boolean;
      profiles: { licence: { document_key: string; renewal: { mode: string } } };
      bindings: { catalogue_id: string; lifecycle_profile_ref: string }[];
    };
    expect(fixture.certified).toBe(false);
    expect(fixture.g6).toBe(false);
    expect(fixture.profiles.licence.document_key).toBe(LICENCE_PROFILE_REF);
    expect(fixture.profiles.licence.renewal.mode).toBe('NEW_LINKED_CASE');
    expect(fixture.bindings.map((b) => b.catalogue_id)).toEqual(
      SAMPLE_LAB_LIFECYCLE_CATALOGUE.bindings.map((b) => b.catalogue_id),
    );
  });

  it('does not invent CMP-015 EXPIRED/RENEWAL_DUE states in the case machine ref', () => {
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.case_machine_ref).toBe('certificate@1.0.0');
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.expiry.credential_status_hooks).toEqual([
      'ACTIVE',
      'RENEWAL_DUE',
      'EXPIRED',
    ]);
  });
});
