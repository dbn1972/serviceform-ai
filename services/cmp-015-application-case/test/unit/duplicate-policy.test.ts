import { describe, expect, it } from 'vitest';
import {
  evaluateDuplicateSubmit,
  PLATFORM_DEFAULT_DUPLICATE_POLICY,
  resolveDuplicatePolicy,
} from '../../src/domain/duplicate-policy.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

describe('C8 duplicate submit policy', () => {
  it('blocks a second in-progress case by default', () => {
    const r = evaluateDuplicateSubmit({
      policy: PLATFORM_DEFAULT_DUPLICATE_POLICY,
      existing: [
        { application_id: A, state: 'DRAFT' },
        { application_id: B, state: 'UNDER_SCRUTINY' },
      ],
      excludeApplicationId: A,
    });
    expect(r.allowed).toBe(false);
    expect(r.detail_code).toBe('DUPLICATE_IN_PROGRESS_BLOCKED');
    expect(r.match?.application_id).toBe(B);
  });

  it('warns but allows when only an issued peer exists', () => {
    const r = evaluateDuplicateSubmit({
      policy: PLATFORM_DEFAULT_DUPLICATE_POLICY,
      existing: [{ application_id: C, state: 'ISSUED' }],
      excludeApplicationId: A,
    });
    expect(r.allowed).toBe(true);
    expect(r.detail_code).toBe('DUPLICATE_ISSUED_WARN');
  });

  it('can tighten issued to BLOCK via metadata/env', () => {
    const policy = resolveDuplicatePolicy({ SF_CMP015_DUPLICATE_ON_ISSUED: 'BLOCK' });
    const r = evaluateDuplicateSubmit({
      policy,
      existing: [{ application_id: C, state: 'ISSUED' }],
      excludeApplicationId: A,
    });
    expect(r.allowed).toBe(false);
    expect(r.detail_code).toBe('DUPLICATE_ISSUED_BLOCKED');
  });

  it('ignores drafts, rejected and withdrawn peers', () => {
    const r = evaluateDuplicateSubmit({
      policy: PLATFORM_DEFAULT_DUPLICATE_POLICY,
      existing: [
        { application_id: B, state: 'DRAFT' },
        { application_id: C, state: 'REJECTED' },
      ],
      excludeApplicationId: A,
    });
    expect(r.allowed).toBe(true);
    expect(r.detail_code).toBe('DUPLICATE_OK');
  });
});
