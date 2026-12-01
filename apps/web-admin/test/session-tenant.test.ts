import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleReadSession, SESSION_COOKIE } from '../lib/handlers';

const TENANT = '33333333-3333-4333-8333-333333333333';

afterEach(() => vi.unstubAllGlobals());

// B12 slice: the Admin UI reads its tenant from the session, never from a typed id.
describe('admin session read exposes tenant from the CMP-004 session', () => {
  it('returns tenant_id for an officer session', async () => {
    process.env['SF_API_BASE_URL'] = 'http://api.local';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ actor_type: 'OFFICER', tenant_id: TENANT })),
    );
    const res = await (handleReadSession(
      new Request('http://admin.local/api/session', {
        headers: { cookie: `${SESSION_COOKIE}=${'a'.repeat(40)}` },
      }),
      ['tenant_admin'],
    ) as unknown as Promise<Response>);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ authenticated: true, tenant_id: TENANT });
  });

  it('is 401 without a session cookie', async () => {
    const res = await (handleReadSession(new Request('http://admin.local/api/session'), [
      'tenant_admin',
    ]) as unknown as Promise<Response>);
    expect(res.status).toBe(401);
  });
});
