import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ErrorAlert, plainFailure } from '../src';

const ctx = { action: 'load the service binding', subject: 'service binding' };

function visible(html: string): string {
  return html.replace(/<details[\s\S]*<\/details>/, '');
}

describe('plainFailure (UAT A11)', () => {
  it('400: explains the content was refused and keeps codes in technical details', () => {
    const f = plainFailure(
      { status: 400, code: 'SF-SYS-003', details: [{ code: 'SCHEMA_INVALID', pointer: '/pins' }] },
      ctx,
    );
    expect(f.reason).toMatch(/did not accept/);
    expect(f.technical).toEqual([
      'HTTP status: 400',
      'Error code: SF-SYS-003',
      'Detail: SCHEMA_INVALID at /pins',
    ]);
    expect(`${f.title} ${f.reason} ${f.next}`).not.toMatch(/SF-|SCHEMA_INVALID/);
  });

  it('400 with PIN_MISSING points to the Studio publication path', () => {
    const f = plainFailure(
      { status: 400, code: 'SF-SYS-003', details: [{ code: 'PIN_MISSING' }] },
      ctx,
    );
    expect(f.reason).toMatch(/pin every metadata version/);
    expect(f.next).toMatch(/Studio/);
    expect(f.reason).not.toMatch(/PIN_MISSING/);
  });

  it('403: says what is not allowed and what to do, without the raw code', () => {
    const f = plainFailure({ status: 403, code: 'SF-AUTH-002' }, ctx);
    expect(f.title).toBe('You are not allowed to load the service binding');
    expect(f.next).toMatch(/Session page/);
    expect(`${f.title} ${f.reason} ${f.next}`).not.toMatch(/SF-AUTH/);
    expect(f.technical).toContain('Error code: SF-AUTH-002');
  });

  it('403 honours a role-specific next step', () => {
    const f = plainFailure(
      { status: 403, code: 'SF-AUTH-002' },
      { ...ctx, forbiddenNext: 'Sign in as TENANT_ADMIN_STUDIO.' },
    );
    expect(f.next).toBe('Sign in as TENANT_ADMIN_STUDIO.');
  });

  it('404: says no such item exists for this id', () => {
    const f = plainFailure({ status: 404, code: 'SF-APP-001' }, ctx);
    expect(f.reason).toBe('No service binding with this id exists in your organisation.');
    expect(f.next).toMatch(/Check the id/);
  });

  it('500 and unreachable host: say the platform did not answer', () => {
    for (const status of [500, 0]) {
      const f = plainFailure({ status, code: 'SF-SYS-004' }, ctx);
      expect(f.reason).toMatch(/did not answer/);
      expect(f.next).toMatch(/try again/);
    }
  });

  it('401 asks the user to sign in', () => {
    expect(plainFailure({ status: 401, code: 'SF-AUTH-001' }, ctx).next).toMatch(/sign in/);
  });
});

describe('ErrorAlert', () => {
  it('renders a UX4G error alert with raw codes only under Technical details', () => {
    const failure = plainFailure({ status: 404, code: 'SF-APP-001' }, ctx);
    const html = renderToStaticMarkup(<ErrorAlert failure={failure} />);
    expect(html).toContain('ux4g-alert ux4g-alert-error');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Technical details');
    expect(html).toContain('SF-APP-001');
    expect(visible(html)).not.toContain('SF-APP-001');
    expect(visible(html)).toContain('No service binding with this id');
  });
});
