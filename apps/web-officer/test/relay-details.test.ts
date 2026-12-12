import { describe, expect, it } from 'vitest';
import { relay } from '../lib/portal/platform';

describe('officer relay error details (C1)', () => {
  it('forwards catalogue detail codes/pointers for FOUR_EYES_OVERRIDE_REQUIRED', async () => {
    const res = relay({
      status: 403,
      body: {
        error_code: 'SF-AUTH-002',
        message: 'Insufficient authorization',
        details: [
          { code: 'FOUR_EYES_OVERRIDE_REQUIRED', pointer: '/override_reason_code' },
          { code: 'IGNORE_ME', pointer: '/x', secret: 'nope' },
        ],
      },
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as {
      error_code: string;
      details: { code?: string; pointer?: string; secret?: string }[];
    };
    expect(body.error_code).toBe('SF-AUTH-002');
    expect(body.details).toEqual([
      { code: 'FOUR_EYES_OVERRIDE_REQUIRED', pointer: '/override_reason_code' },
      { code: 'IGNORE_ME', pointer: '/x' },
    ]);
    expect(body.details[1]?.secret).toBeUndefined();
  });
});
