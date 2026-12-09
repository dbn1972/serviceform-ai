import {
  toPortalApplication,
  type PlatformApplication,
} from '../../../../../lib/portal/applications';
import { indicativeSummary } from '../../../../../lib/portal/indicative';
import { offeredForm, serviceName } from '../../../../../lib/portal/forms';
import { catalogueIdForCase } from '../../../../../lib/portal/catalogue-resolve';
import { readIssuance, readRejection, readWorkingData } from '../../../../../lib/portal/cases';
import { currentCitizen, isUuid, json, platform, relay } from '../../../../../lib/portal/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** One application, if CMP-015/OPA allow this citizen to read it. */
export async function GET(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const citizen = await currentCitizen(request);
  if (!citizen) return json(401, { error_code: 'SF-AUTH-001', message: 'Sign in to continue' });
  if (!isUuid(id)) {
    return json(404, { error_code: 'SF-SYS-002', message: 'We could not find this application.' });
  }
  const res = await platform('GET', `/v1/applications/${id}`, { token: citizen.token });
  const app = res.body['application'] as PlatformApplication | undefined;
  if (res.status === 403 || res.status === 404) {
    return json(404, { error_code: 'SF-SYS-002', message: 'We could not find this application.' });
  }
  if (res.status !== 200 || !app) return relay(res);
  const data = await readWorkingData(citizen, id);
  const catalogueId = catalogueIdForCase(app);
  const checks = offeredForm(catalogueId)?.template.indicative_checks ?? [];
  return json(200, {
    application: {
      ...toPortalApplication(
        app,
        data,
        await readIssuance(citizen, app),
        catalogueId,
        await readRejection(citizen, app),
        indicativeSummary(checks, data),
      ),
      /** Pack display name from catalogue metadata — never hard-coded Residence. */
      service_name: serviceName(catalogueId),
    },
    source: 'PLATFORM',
    g6_issued: false,
  });
}
