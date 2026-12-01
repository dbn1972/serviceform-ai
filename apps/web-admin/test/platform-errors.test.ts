import { describe, expect, it } from 'vitest';

import { platformErrorMessage } from '../lib/platform-errors';

describe('platformErrorMessage', () => {
  it('maps SF-AUTH-002 to plain language', () => {
    expect(platformErrorMessage({ error_code: 'SF-AUTH-002' })).toMatch(/TENANT_ADMIN_STUDIO/);
  });

  it('prefers API message when present', () => {
    expect(
      platformErrorMessage({
        error_code: 'SF-AUTH-002',
        message: 'Custom denial from platform',
      }),
    ).toBe('Custom denial from platform');
  });
});
