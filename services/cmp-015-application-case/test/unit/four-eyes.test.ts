import { describe, expect, it } from 'vitest';
import {
  evaluateFourEyes,
  priorScrutinyActorId,
  resolveFourEyesMode,
} from '../../src/domain/four-eyes.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('C1 four-eyes evaluation', () => {
  it('finds the prior scrutiny forward actor', () => {
    expect(
      priorScrutinyActorId([
        { command: 'ENTER_SCRUTINY', actor_type: 'OFFICER', actor_id: A },
        { command: 'ENTER_DECISION_PENDING', actor_type: 'OFFICER', actor_id: A },
      ]),
    ).toBe(A);
  });

  it('allows different officers without override', () => {
    const r = evaluateFourEyes({
      mode: 'OVERRIDE',
      command: 'RECORD_APPROVED',
      actorType: 'OFFICER',
      actorId: B,
      transitions: [{ command: 'ENTER_DECISION_PENDING', actor_type: 'OFFICER', actor_id: A }],
      overrideReasonCode: null,
    });
    expect(r).toMatchObject({ allowed: true, same_person: false, detail_code: 'FOUR_EYES_OK' });
  });

  it('OVERRIDE mode refuses same person without a logged reason', () => {
    const r = evaluateFourEyes({
      mode: 'OVERRIDE',
      command: 'RECORD_APPROVED',
      actorType: 'OFFICER',
      actorId: A,
      transitions: [{ command: 'ENTER_DECISION_PENDING', actor_type: 'OFFICER', actor_id: A }],
      overrideReasonCode: null,
    });
    expect(r.allowed).toBe(false);
    expect(r.detail_code).toBe('FOUR_EYES_OVERRIDE_REQUIRED');
  });

  it('OVERRIDE mode records a logged reason for same person', () => {
    const r = evaluateFourEyes({
      mode: 'OVERRIDE',
      command: 'RECORD_REJECTED',
      actorType: 'OFFICER',
      actorId: A,
      transitions: [{ command: 'ENTER_DECISION_PENDING', actor_type: 'OFFICER', actor_id: A }],
      overrideReasonCode: 'SOLE_ELIGIBLE_OFFICER',
    });
    expect(r).toMatchObject({
      allowed: true,
      requires_override: true,
      detail_code: 'FOUR_EYES_OVERRIDE_RECORDED',
    });
  });

  it('ENFORCE mode never allows same person', () => {
    const r = evaluateFourEyes({
      mode: 'ENFORCE',
      command: 'RECORD_APPROVED',
      actorType: 'OFFICER',
      actorId: A,
      transitions: [{ command: 'ENTER_DECISION_PENDING', actor_type: 'OFFICER', actor_id: A }],
      overrideReasonCode: 'SOLE_ELIGIBLE_OFFICER',
    });
    expect(r.allowed).toBe(false);
    expect(r.detail_code).toBe('FOUR_EYES_ENFORCED');
  });

  it('ALLOW mode (SAMPLE_LAB overlay) permits same person silently', () => {
    const r = evaluateFourEyes({
      mode: 'ALLOW',
      command: 'RECORD_APPROVED',
      actorType: 'OFFICER',
      actorId: A,
      transitions: [{ command: 'ENTER_DECISION_PENDING', actor_type: 'OFFICER', actor_id: A }],
      overrideReasonCode: null,
    });
    expect(r.allowed).toBe(true);
    expect(r.detail_code).toBe('FOUR_EYES_OK');
  });

  it('resolves platform default OVERRIDE and lab ALLOW overlay', () => {
    expect(resolveFourEyesMode({ SF_ENVIRONMENT: 'PRODUCTION' })).toBe('OVERRIDE');
    expect(resolveFourEyesMode({ SF_ENVIRONMENT: 'CI' })).toBe('ALLOW');
    expect(
      resolveFourEyesMode({
        SF_ENVIRONMENT: 'PRODUCTION',
        SF_CMP015_FOUR_EYES_MODE: 'ENFORCE',
      }),
    ).toBe('ENFORCE');
    expect(
      resolveFourEyesMode({
        SF_ENVIRONMENT: 'PRODUCTION',
        SF_SAMPLE_LAB_FOUR_EYES_OVERLAY: 'ALLOW',
      }),
    ).toBe('ALLOW');
  });
});
