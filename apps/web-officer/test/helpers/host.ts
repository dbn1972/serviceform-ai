import { vi } from 'vitest';

export const API = 'http://platform.test';
export const TOKEN = 'T'.repeat(43);
export const OFFICER_ID = '99999999-8888-4777-8666-555555555555';
export const CASE_ID = '11111111-2222-4333-8444-555555555555';
export const DOC_ID = '22222222-3333-4444-8555-666666666666';

export type Call = { method: string; path: string; body: unknown };
export type Reply = {
  status: number;
  body?: Record<string, unknown>;
  raw?: Uint8Array;
  headers?: Record<string, string>;
};

/** Stand-in platform host: routes `${method} ${path}` to a reply and records every call. */
export function platformHost(routes: Record<string, Reply | ((call: Call) => Reply)>): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const path = url.replace(API, '');
    const call: Call = {
      method: init.method ?? 'GET',
      path,
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    const route = routes[`${call.method} ${path}`];
    const reply =
      typeof route === 'function'
        ? route(call)
        : (route ?? { status: 404, body: { error_code: 'SF-SYS-002' } });
    if (reply.raw) {
      return new Response(Buffer.from(reply.raw), {
        status: reply.status,
        ...(reply.headers ? { headers: reply.headers } : {}),
      });
    }
    return new Response(JSON.stringify(reply.body ?? {}), { status: reply.status });
  });
  return calls;
}

export const SIGNED_IN: Record<string, Reply> = {
  'GET /v1/identity/me': {
    status: 200,
    body: {
      actor_type: 'OFFICER',
      subject_id: OFFICER_ID,
      roles: ['SAMPLE_LAB_CASE_OFFICER'],
    },
  },
};

export function browser(method: string, url: string, body?: unknown) {
  return new Request(`http://127.0.0.1:3001${url}`, {
    method,
    headers: {
      host: '127.0.0.1:3001',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
      cookie: `sf_officer_session=${TOKEN}`,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

export const ctxWithDocument = (id: string, documentId: string) => ({
  params: Promise.resolve({ id, documentId }),
});

export function caseOf(state: string, version = 5) {
  return {
    application_id: CASE_ID,
    state,
    aggregate_version: version,
    created_at: '2026-11-24T10:00:00.000Z',
    updated_at: '2026-11-24T10:00:00.000Z',
    submitted_at: '2026-11-24T10:00:00.000Z',
  };
}
