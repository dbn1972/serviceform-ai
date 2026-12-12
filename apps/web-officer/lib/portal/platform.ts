import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

/**
 * Officer workbench BFF → platform (SF-CON-PORTAL-SESSION, ADR-0007 D-3). Server-only.
 * The cookie holds only the CMP-004 opaque officer session token; identity, tenant and roles are
 * re-derived from CMP-004 per request. Tenant/identity client headers are never forwarded.
 * For ADR-0008 / SEC F-08 the BFF may set X-Forwarded-For to the observed browser address.
 */
export const SESSION_COOKIE = 'sf_officer_session';
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

/** Address the BFF observed for the browser hop (ADR-0008). See citizen portal helper. */
export function observedClientAddress(request: Request): string | undefined {
  const real = request.headers.get('x-real-ip')?.trim();
  if (real && isIP(real)) return real;
  const forwarded = request.headers.get('x-forwarded-for');
  if (!forwarded) return undefined;
  const parts = forwarded
    .split(',')
    .map((part) => part.trim())
    .filter((part) => isIP(part) !== 0);
  if (parts.length === 0) return undefined;
  if (process.env['SF_BFF_TRUST_INGRESS'] === '1') return parts[0];
  return parts[parts.length - 1];
}

const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

function apiBase(): string {
  const base = (process.env['SF_API_BASE_URL'] ?? '').replace(/\/$/, '');
  if (!base) throw new Error('SF_API_BASE_URL is not configured');
  return base;
}

/** SIMULATED IdP sign-in is only offered in LOCAL/CI. */
export function simulationAllowed(): boolean {
  return ['LOCAL', 'CI'].includes(process.env['SF_ENVIRONMENT'] ?? 'LOCAL');
}

export function sessionToken(request: Request): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf('=');
    if (eq > 0 && trimmed.slice(0, eq) === SESSION_COOKIE) {
      const raw = trimmed.slice(eq + 1);
      return TOKEN_RE.test(raw) ? raw : null;
    }
  }
  return null;
}

export function sessionCookie(token: string, maxAge: number): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (process.env.NODE_ENV === 'production' || process.env['SF_COOKIE_SECURE'] === '1') {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export interface PlatformResponse {
  status: number;
  body: Record<string, unknown>;
}

export async function platform(
  method: 'GET' | 'POST',
  path: string,
  opts: {
    token?: string | null;
    body?: unknown;
    idempotent?: boolean;
    from?: Request;
    clientAddress?: string | null;
  } = {},
): Promise<PlatformResponse> {
  const headers: Record<string, string> = {
    accept: 'application/json',
    'x-correlation-id': randomUUID(),
  };
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.token) headers['authorization'] = `Bearer ${opts.token}`;
  if (opts.idempotent) headers['idempotency-key'] = `workbench-${randomUUID()}`;
  const client =
    opts.clientAddress?.trim() || (opts.from ? observedClientAddress(opts.from) : undefined);
  if (client) headers['x-forwarded-for'] = client;
  try {
    const res = await fetch(`${apiBase()}${path}`, {
      method,
      headers,
      redirect: 'error',
      cache: 'no-store',
      ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: res.status, body: body && typeof body === 'object' ? body : {} };
  } catch {
    return {
      status: 503,
      body: { error_code: 'SF-SYS-004', message: 'Service temporarily unavailable' },
    };
  }
}

export interface Officer {
  token: string;
  officer_id: string;
  roles: string[];
}

/** CMP-004 `GET /v1/identity/me`; only an active OFFICER session counts. */
export async function currentOfficer(request: Request): Promise<Officer | null> {
  const token = sessionToken(request);
  if (!token) return null;
  const me = await platform('GET', '/v1/identity/me', { token });
  if (me.status !== 200 || me.body['actor_type'] !== 'OFFICER' || !isUuid(me.body['subject_id'])) {
    return null;
  }
  const roles = Array.isArray(me.body['roles'])
    ? me.body['roles'].filter((r): r is string => typeof r === 'string')
    : [];
  return { token, officer_id: me.body['subject_id'], roles };
}

export function json(
  status: number,
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });
}

export function relay(res: PlatformResponse): Response {
  const code = typeof res.body['error_code'] === 'string' ? res.body['error_code'] : 'SF-SYS-001';
  const message = typeof res.body['message'] === 'string' ? res.body['message'] : 'Request denied';
  const status = res.status >= 400 && res.status < 600 ? res.status : 502;
  // Forward catalogue detail codes/pointers only (C1 FOUR_EYES_* etc.). Never echo row content.
  const rawDetails = res.body['details'];
  const details = Array.isArray(rawDetails)
    ? rawDetails
        .filter((d): d is Record<string, unknown> => !!d && typeof d === 'object')
        .map((d) => {
          const out: Record<string, string> = {};
          if (typeof d['code'] === 'string') out.code = d['code'];
          if (typeof d['pointer'] === 'string') out.pointer = d['pointer'];
          return out;
        })
        .filter((d) => Object.keys(d).length > 0)
    : undefined;
  return json(status, {
    error_code: code,
    message,
    ...(details && details.length > 0 ? { details } : {}),
  });
}

const FORBIDDEN_TENANT_HEADERS = new Set(['x-roles', 'x-org-id', 'x-actor-type', 'x-assurance']);

function isForbiddenTenantHeaderName(name: string): boolean {
  const n = name.toLowerCase();
  return n.includes('tenant') || n.startsWith('x-sf-') || FORBIDDEN_TENANT_HEADERS.has(n);
}

function forwardedDeclaresTenant(value: string): boolean {
  const lower = value.toLowerCase();
  for (let i = 0; i < lower.length; i += 1) {
    if (!lower.startsWith('tenant', i)) continue;
    if (i > 0) {
      const prev = lower.charCodeAt(i - 1);
      if (prev !== 59 && prev !== 32 && prev !== 9 && prev !== 13 && prev !== 10) continue;
    }
    let j = i + 6;
    while (j < lower.length && (lower.charCodeAt(j) === 32 || lower.charCodeAt(j) === 9)) j += 1;
    if (j < lower.length && lower[j] === '=') return true;
  }
  return false;
}

/**
 * SF-TEN-002 / INT-011: client must never name tenant, roles, or actor. Session identity comes
 * only from the CMP-004 opaque cookie re-derived server-side. Fail closed before any platform call.
 */
export function tenantIdentifyingRefusal(request: Request): Response | null {
  for (const [name, value] of request.headers.entries()) {
    if (isForbiddenTenantHeaderName(name)) {
      return json(403, {
        error_code: 'SF-TEN-002',
        message: 'Tenant context comes only from your session',
      });
    }
    if (name.toLowerCase() === 'forwarded' && forwardedDeclaresTenant(value)) {
      return json(403, {
        error_code: 'SF-TEN-002',
        message: 'Tenant context comes only from your session',
      });
    }
  }
  return null;
}

/**
 * CSRF guard for cookie-authenticated writes (SameSite=Lax alone admits same-site siblings and
 * cross-site simple requests). Browsers always send Sec-Fetch-Site and/or Origin on such requests;
 * JSON is required so a cross-site `text/plain` or form POST cannot reach the platform.
 */
export function crossSiteRefusal(request: Request): Response | null {
  const refused = () =>
    json(403, { error_code: 'SF-AUTH-002', message: 'Cross-site request refused' });
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return refused();
  const origin = request.headers.get('origin');
  if (origin) {
    let host: string;
    try {
      host = new URL(origin).host;
    } catch {
      return refused();
    }
    if (host !== request.headers.get('host')) return refused();
  }
  if (request.method !== 'DELETE') {
    const type = (request.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase();
    if (type !== 'application/json') {
      return json(415, {
        error_code: 'SF-SYS-003',
        message: 'Send the request as application/json',
      });
    }
  }
  return null;
}

export interface PlatformBytes {
  status: number;
  bytes: Uint8Array | null;
  contentType: string | null;
}

/** Binary GET to the platform (evidence viewer). Same auth/headers as `platform`; no body parse. */
export async function platformBytes(
  path: string,
  opts: { token: string; from?: Request },
): Promise<PlatformBytes> {
  const headers: Record<string, string> = {
    accept: '*/*',
    'x-correlation-id': randomUUID(),
    authorization: `Bearer ${opts.token}`,
  };
  const client = opts.from ? observedClientAddress(opts.from) : undefined;
  if (client) headers['x-forwarded-for'] = client;
  try {
    const res = await fetch(`${apiBase()}${path}`, {
      method: 'GET',
      headers,
      redirect: 'error',
      cache: 'no-store',
    });
    if (res.status !== 200) return { status: res.status, bytes: null, contentType: null };
    return {
      status: 200,
      bytes: new Uint8Array(await res.arrayBuffer()),
      contentType: res.headers.get('content-type'),
    };
  } catch {
    return { status: 503, bytes: null, contentType: null };
  }
}
