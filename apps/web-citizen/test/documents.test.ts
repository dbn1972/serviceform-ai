import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  assertAllowedUpload,
  isTechnicallyAccepted,
  sanitizeFileName,
  sha256Hex,
  toDeficiencyEvidence,
  uploadEvidenceDocument,
  UNREADABLE_FILE_MESSAGE,
  type DocumentView,
} from '../lib/portal/documents';
import { crossSiteRefusal } from '../lib/portal/platform';

// REQ SF-49: CMP-013 technical-accept helpers fail closed; never claim business verification.
describe('citizen document upload helpers (SF-49)', () => {
  it('accepts policy-aligned PDF/PNG/JPEG sizes and refuses others', () => {
    expect(assertAllowedUpload({ contentType: 'application/pdf', byteSize: 100 })).toEqual({
      ok: true,
    });
    expect(assertAllowedUpload({ contentType: 'image/png', byteSize: 1 })).toEqual({ ok: true });
    expect(assertAllowedUpload({ contentType: 'text/plain', byteSize: 10 }).ok).toBe(false);
    expect(assertAllowedUpload({ contentType: 'application/pdf', byteSize: 0 }).ok).toBe(false);
    expect(assertAllowedUpload({ contentType: 'application/pdf', byteSize: 2_000_000 }).ok).toBe(
      false,
    );
  });

  it('maps AVAILABLE documents to deficiency evidence refs', () => {
    const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    expect(toDeficiencyEvidence(id)).toEqual({
      evidence_ref: id,
      kind_code: 'CITIZEN_UPLOAD',
    });
  });

  it('treats only AVAILABLE + technically_accepted as usable evidence', () => {
    const available: DocumentView = {
      document_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      status: 'AVAILABLE',
      technically_accepted: true,
    };
    const pending: DocumentView = {
      document_id: available.document_id,
      status: 'SCAN_PENDING',
      technically_accepted: false,
    };
    expect(isTechnicallyAccepted(available)).toBe(true);
    expect(isTechnicallyAccepted(pending)).toBe(false);
    expect(isTechnicallyAccepted(null)).toBe(false);
  });

  it('sanitizes file names and hashes bytes without logging content', () => {
    expect(sanitizeFileName('../../etc/passwd.pdf')).toBe('.._.._etc_passwd.pdf');
    expect(sanitizeFileName('')).toBe('evidence.bin');
    const bytes = new TextEncoder().encode('%PDF-1.7\nlab\n%%EOF\n');
    expect(sha256Hex(bytes)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('allows same-origin multipart only when opted in (SF-49 document upload)', async () => {
    const multipart = new Request('http://127.0.0.1:3000/api/portal/documents', {
      method: 'POST',
      headers: {
        'content-type': 'multipart/form-data; boundary=----lab',
        origin: 'http://127.0.0.1:3000',
        host: '127.0.0.1:3000',
        'sec-fetch-site': 'same-origin',
      },
    });
    expect(crossSiteRefusal(multipart)).not.toBeNull();
    expect(crossSiteRefusal(multipart, { allowMultipart: true })).toBeNull();
    const plain = new Request('http://127.0.0.1:3000/api/portal/documents', {
      method: 'POST',
      headers: {
        'content-type': 'text/plain',
        origin: 'http://127.0.0.1:3000',
        host: '127.0.0.1:3000',
        'sec-fetch-site': 'same-origin',
      },
    });
    const refused = crossSiteRefusal(plain, { allowMultipart: true });
    expect(refused?.status).toBe(415);
  });
});

describe('corrupt file message (UAT A19a)', () => {
  const API = 'http://platform.test';
  const citizen = {
    token: 'T'.repeat(43),
    citizen_id: '99999999-8888-4777-8666-555555555555',
  } as never;
  const bytes = new TextEncoder().encode('%PDF-1.7 corrupt');

  async function upload(failAt: 'complete' | 'scan' | 'rejected') {
    process.env['SF_API_BASE_URL'] = API;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
      const path = url.replace(API, '');
      const ok = (status: number, body: Record<string, unknown>) =>
        new Response(JSON.stringify(body), { status });
      if (path === '/v1/documents/upload-sessions')
        return ok(201, {
          session_id: 's',
          document_id: 'd'.repeat(8) + '-dddd-4ddd-8ddd-' + 'd'.repeat(12),
          upload: { method: 'PUT', url: 'sim://u' },
        });
      if (path === '/v1/simulated/document-puts') return ok(200, {});
      if (path.endsWith('/complete'))
        return failAt === 'complete'
          ? ok(422, { error_code: 'SF-EVD-002', message: 'Evidence expired or invalid' })
          : ok(200, { status: 'SCAN_PENDING' });
      if (path.startsWith('/v1/simulated/document-scans/'))
        return failAt === 'scan'
          ? ok(422, { error_code: 'SF-EVD-002', message: 'Evidence expired or invalid' })
          : ok(200, {});
      if (init.method === undefined || init.method === 'GET')
        return ok(200, { document_id: 'x', status: 'REJECTED', technically_accepted: false });
      return ok(404, {});
    });
    return uploadEvidenceDocument(citizen, {
      bytes,
      contentType: 'application/pdf',
      fileName: 'bad.pdf',
      idempotencyKey: 'k',
    });
  }

  afterEach(() => vi.unstubAllGlobals());

  it.each(['complete', 'scan', 'rejected'] as const)(
    '%s failure shows the plain sentence',
    async (at) => {
      const result = await upload(at);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.message).toBe(UNREADABLE_FILE_MESSAGE);
        expect(result.message).not.toMatch(/expired/i);
      }
    },
  );
});
