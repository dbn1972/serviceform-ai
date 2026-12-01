import { ErrorAlert } from '@serviceform/ui-ux4g';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { failureFrom, unreachableFailure } from '../lib/failure';

const users = { action: 'work with tenant users', subject: 'user' };
const binding = { action: 'work with this service binding', subject: 'service binding' };
const discovery = { action: 'search the service catalogue', subject: 'catalogue' };

function shown(failure: ReturnType<typeof failureFrom>): string {
  return renderToStaticMarkup(<ErrorAlert failure={failure} />).replace(
    /<details[\s\S]*<\/details>/,
    '',
  );
}

describe('Admin plain-language failures (UAT A11)', () => {
  it('Users SF-AUTH-002 (403) names the role to sign in as, no bare code', () => {
    const f = failureFrom(
      403,
      { error_code: 'SF-AUTH-002' },
      { ...users, forbiddenNext: 'Sign in as the tenant admin (TENANT_ADMIN_STUDIO).' },
    );
    const html = shown(f);
    expect(html).toContain('You are not allowed to work with tenant users');
    expect(html).toContain('TENANT_ADMIN_STUDIO');
    expect(html).not.toContain('SF-AUTH-002');
  });

  it('Discovery 403 shows an alert instead of nothing', () => {
    const html = shown(failureFrom(403, { error_code: 'SF-AUTH-002' }, discovery));
    expect(html).toContain('ux4g-alert-error');
    expect(html).toContain('You are not allowed to search the service catalogue');
  });

  it('Bindings SF-SYS-003 (400) is explained and PIN_MISSING points to Studio', () => {
    const f = failureFrom(
      400,
      { error_code: 'SF-SYS-003', details: [{ code: 'PIN_MISSING', pointer: '/service' }] },
      binding,
    );
    const html = shown(f);
    expect(html).toContain('Studio publication path');
    expect(html).not.toContain('SF-SYS-003');
    expect(f.technical).toContain('Detail: PIN_MISSING at /service');
  });

  it('404 says no binding with this id', () => {
    expect(shown(failureFrom(404, { error_code: 'SF-APP-001' }, binding))).toContain(
      'No service binding with this id exists',
    );
  });

  it('500 and unreachable say the platform did not answer', () => {
    expect(shown(failureFrom(500, { error_code: 'SF-SYS-004' }, users))).toContain(
      'did not answer',
    );
    expect(shown(unreachableFailure(users))).toContain('did not answer');
  });
});
