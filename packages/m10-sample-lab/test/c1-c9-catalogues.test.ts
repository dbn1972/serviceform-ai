import { describe, expect, it } from 'vitest';
import { SAMPLE_LAB_AGE_FIELD_HOOKS, ageHookHasConfiguredBounds } from '../src/age-field-hooks.js';
import { SAMPLE_LAB_DUPLICATE_POLICY } from '../src/duplicate-policy-catalogue.js';
import { SAMPLE_LAB_FOUR_EYES_CATALOGUE } from '../src/four-eyes-catalogue.js';
import {
  LICENCE_PROFILE_REF,
  SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE,
  assertRenewalIsNewLinkedCase,
  licenceExpiryConfigured,
} from '../src/lifecycle-profiles.js';
import { SAMPLE_LAB_LOCALIZATION_LAUNCH } from '../src/localization-launch.js';
import { SAMPLE_LAB_REJECT_REASON_CATALOGUE } from '../src/reject-reason-catalogue.js';

describe('C1–C9 SAMPLE_LAB catalogues (owner-accepted placeholders)', () => {
  it('C1 four-eyes lab overlay is ALLOW with override catalogue', () => {
    expect(SAMPLE_LAB_FOUR_EYES_CATALOGUE.mode).toBe('ALLOW');
    expect(SAMPLE_LAB_FOUR_EYES_CATALOGUE.platform_default_mode).toBe('OVERRIDE');
    expect(SAMPLE_LAB_FOUR_EYES_CATALOGUE.override_reasons.length).toBeGreaterThan(0);
  });

  it('C3 keep coded reasons and appeal off', () => {
    expect(SAMPLE_LAB_REJECT_REASON_CATALOGUE.appeal.configured).toBe(false);
    expect(SAMPLE_LAB_REJECT_REASON_CATALOGUE.reasons.every((r) => r.reason_code)).toBe(true);
  });

  it('C4 age hooks are SAMPLE_LAB_DUMMY placeholders without invented ages', () => {
    expect(SAMPLE_LAB_AGE_FIELD_HOOKS.date_in_future_refused).toBe(true);
    for (const hook of SAMPLE_LAB_AGE_FIELD_HOOKS.hooks) {
      expect(hook.policy_kind).toBe('SAMPLE_LAB_DUMMY');
      expect(ageHookHasConfiguredBounds(hook)).toBe(false);
    }
  });

  it('C6 launch locales are English + Hindi', () => {
    expect(SAMPLE_LAB_LOCALIZATION_LAUNCH.locales.map((l) => l.tag)).toEqual(['en', 'hi']);
  });

  it('C8 duplicate policy warns on issued and blocks in-progress', () => {
    expect(SAMPLE_LAB_DUPLICATE_POLICY.on_issued).toBe('WARN');
    expect(SAMPLE_LAB_DUPLICATE_POLICY.on_in_progress).toBe('BLOCK');
  });

  it('C7 licence@1.0.0 renewal is NEW_LINKED_CASE with null expiry statute', () => {
    expect(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE.document_key).toBe(LICENCE_PROFILE_REF);
    expect(() => assertRenewalIsNewLinkedCase()).not.toThrow();
    expect(licenceExpiryConfigured(SAMPLE_LAB_LICENCE_LIFECYCLE_PROFILE)).toBe(false);
  });
});
