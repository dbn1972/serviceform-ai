import { readWorkingData } from '../../../../../../lib/portal/cases';
import { listCaseEvidence } from '../../../../../../lib/portal/evidence';
import {
  currentOfficer,
  isUuid,
  json,
  platform,
  relay,
  tenantIdentifyingRefusal,
} from '../../../../../../lib/portal/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Evidence documents the case references (submission + deficiency re-uploads). */
export async function GET(request: Request, ctx: Ctx) {
  const tenancy = tenantIdentifyingRefusal(request);
  if (tenancy) return tenancy;
  const { id } = await ctx.params;
  const officer = await currentOfficer(request);
  if (!officer) return json(401, { error_code: 'SF-AUTH-001', message: 'Sign in to continue' });
  if (!isUuid(id)) return json(404, { error_code: 'SF-SYS-002', message: 'Not found' });
  const app = await platform('GET', `/v1/applications/${id}`, { token: officer.token });
  if (app.status !== 200) return relay(app);
  const listed = await listCaseEvidence(officer, id, await readWorkingData(officer, id));
  if (!listed.ok) return relay(listed.res);
  return json(200, {
    application_id: id,
    items: listed.items.map((item) => ({
      ...item,
      view_path: `/api/portal/applications/${id}/evidence/${item.document_id}`,
    })),
    business_verified: false,
    certified: false,
    g6_issued: false,
  });
}
