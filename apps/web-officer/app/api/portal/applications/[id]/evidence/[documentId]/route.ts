import { readWorkingData } from '../../../../../../../lib/portal/cases';
import { readCaseEvidenceBytes } from '../../../../../../../lib/portal/evidence';
import {
  currentOfficer,
  isUuid,
  json,
  platform,
  relay,
  tenantIdentifyingRefusal,
} from '../../../../../../../lib/portal/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string; documentId: string }> };

/**
 * Inline evidence bytes (PDF/PNG/JPEG) for a document this case references. Same-origin framing
 * is allowed for this path only (see next.config.ts); content is never cacheable or sniffable.
 */
export async function GET(request: Request, ctx: Ctx) {
  const tenancy = tenantIdentifyingRefusal(request);
  if (tenancy) return tenancy;
  const { id, documentId } = await ctx.params;
  const officer = await currentOfficer(request);
  if (!officer) return json(401, { error_code: 'SF-AUTH-001', message: 'Sign in to continue' });
  if (!isUuid(id) || !isUuid(documentId)) {
    return json(404, { error_code: 'SF-SYS-002', message: 'Not found' });
  }
  const app = await platform('GET', `/v1/applications/${id}`, { token: officer.token });
  if (app.status !== 200) return relay(app);
  const got = await readCaseEvidenceBytes(
    officer,
    id,
    await readWorkingData(officer, id),
    documentId,
    request,
  );
  if (!got.ok) {
    const status = got.status === 403 || got.status === 404 ? 404 : got.status;
    return json(status >= 400 && status < 600 ? status : 502, {
      error_code: status === 404 ? 'SF-SYS-002' : 'SF-SYS-004',
      message: status === 404 ? 'Document not found' : 'Document temporarily unavailable',
    });
  }
  return new Response(Buffer.from(got.bytes), {
    status: 200,
    headers: {
      'content-type': got.contentType,
      'content-disposition': 'inline; filename="evidence"',
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
